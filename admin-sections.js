/* أقسام لوحة الأدمن: المواد والدروس، المدرسون والسناتر، الاختبارات، الإعدادات، الصلاحيات، المستخدمون.
   بتحتاج ملف admin-panel.sql يكون اتنفّذ في Supabase الأول. */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

import { safeContentLink } from "./safe-content-link.js";

const SB_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
const SB_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
/* نفس العميل اللي admin.html عامله (window.__sb). عميلين على نفس مفتاح التخزين
   بيجدّدوا الـ refresh token في نفس اللحظة، وواحد فيهم بياخد "Already Used"
   فالجلسة بتضيع ولوحة الأدمن بتفصل. لو __sb مش موجود بنعمل عميل زي الأول. */
const sb = window.__sb || createClient(SB_URL, SB_KEY);
const $ = id => document.getElementById(id);

const SQL_HINT = "القسم ده محتاج جداول جديدة في Supabase. شغّل ملف admin-panel.sql في SQL Editor > New query > Run، وبعدها اضغط «تحديث».";
const TRACKS = { sci_general: "علمي عام", lit_general: "أدبي عام", sci_azhar: "علمي أزهر", lit_azhar: "أدبي أزهر", both: "الاتنين (كل الشعب)", sci: "علمي", lit: "أدبي" };
const CSTATUS = { published: "منشور", soon: "قريباً", draft: "مسودة" };
const VSTATUS = { published: "ظاهر", hidden: "مخفي" };
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = n => Number(n || 0).toLocaleString("ar-EG");
const state = { user: null, ready: false };

/* ---------- إشعارات التسجيل (Web Push) ---------- */
const VAPID_PUBLIC = "BBkSX9_qKQU9CyifP1oQ0XlLJ0Dx89mRH0lpUn9mm3OdsIHIcCW72hhGBux7a_skm6kjn6WFPmGCdabRS1awVsU";
function pushReady() {
  return typeof navigator !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
function b64ToBytes(s) {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
async function pushSave(reg) {
  const sub = await reg.pushManager.getSubscription();
  if (!sub) return null;
  const j = sub.toJSON();
  const u = await sb.auth.getUser();
  const uid = u && u.data && u.data.user ? u.data.user.id : null;
  if (!uid) throw new Error("مش قادر أحدد حسابك");
  const r = await sb.from("push_subscriptions").upsert({
    user_id: uid,
    endpoint: sub.endpoint,
    p256dh: (j.keys && j.keys.p256dh) || "",
    auth: (j.keys && j.keys.auth) || "",
    ua: String(navigator.userAgent || "").slice(0, 200)
  }, { onConflict: "endpoint" });
  if (r.error) throw r.error;
  return sub;
}
async function mountPush(container) {
  let host = $("pushCardHost");
  if (!host) {
    host = document.createElement("div");
    host.id = "pushCardHost";
    container.appendChild(host);
  }
  if (!pushReady()) {
    host.innerHTML = '<section class="card"><h2>إشعارات التسجيل</h2><p style="opacity:.75;margin:0">المتصفح ده مش بيدعم الإشعارات. افتح لوحة الأدمن من كروم على الأندرويد.</p></section>';
    return null;
  }
  host.innerHTML = '<section class="card"><h2>إشعارات التسجيل</h2>'
    + '<p style="opacity:.75;margin:0 0 12px">فعّل الإشعارات على الموبايل، ويوصلك إشعار أول ما يسجل طالب جديد — من غير ما تفتح اللوحة.</p>'
    + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
    + '<button class="btn primary" id="pushEnable" type="button">فعّل إشعارات التسجيل</button>'
    + '<span id="pushStatus" style="font-size:13px;opacity:.8"></span></div>'
    + '<p id="pushHint" style="font-size:12px;opacity:.6;margin:10px 0 0"></p></section>';
  const btn = $("pushEnable"), status = $("pushStatus"), hint = $("pushHint");
  const setStatus = (t, h) => { if (status) status.textContent = t; if (hint) hint.textContent = h || ""; };

  if (Notification.permission === "denied") {
    setStatus("الإذن مرفوض على المتصفح ده", "افتح إعدادات الموقع في كروم > الإشعارات > اسمح، وبعدها افتح الصفحة تاني.");
  }
  try {
    const reg = await navigator.serviceWorker.register("./push-sw.js", { scope: "./" });
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      setStatus("مفعّلة على الجهاز ده ✓", "الإشعارات هتوصل على الجهاز ده.");
      btn.textContent = "تحديث الربط";
      pushSave(reg).catch(function () {});
    } else if (Notification.permission !== "denied") {
      setStatus("مش مفعّلة على الجهاز ده");
    }
    btn.onclick = async function () {
      btn.disabled = true;
      try {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          setStatus("الإذن مرفوض", "لازم تسمح بالإشعارات من المتصفح الأول.");
          return;
        }
        let s = await reg.pushManager.getSubscription();
        if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC) });
        await pushSave(reg);
        setStatus("مفعّلة على الجهاز ده ✓", "أول ما يسجل طالب جديد هيوصلك إشعار.");
        btn.textContent = "تحديث الربط";
      } catch (e) {
        setStatus("حصلت مشكلة", String((e && e.message) || e));
      } finally { btn.disabled = false; }
    };
  } catch (e) {
    setStatus("الإشعارات مش متظبطة", String((e && e.message) || e));
  }
  return null;
}


function toast(text, type) {
  const host = $("toastHost");
  if (!host) return;
  const div = document.createElement("div");
  div.className = "toast " + (type || "success");
  div.textContent = text;
  host.appendChild(div);
  setTimeout(() => { div.classList.add("out"); setTimeout(() => div.remove(), 350); }, 2600);
}
function note(hostId, text, type) {
  const host = $(hostId);
  if (!host) return;
  const t = (text === SQL_HINT) ? "" : (type || "");   /* نقص الجداول مش خطأ، ده خطوة لسه */
  host.replaceChildren();
  if (!text) return;
  const message = document.createElement("div");
  message.className = "notice " + t;
  message.setAttribute("role", t === "error" ? "alert" : "status");
  message.textContent = text;
  host.append(message);
}
function clearNote(hostId) { note(hostId, ""); }

function describe(error) {
  const msg = (error && (error.message || error.error_description || error.details)) || "";
  if (/relation .* does not exist|could not find|schema cache|does not exist/i.test(msg)) return SQL_HINT;
  if (/permission denied for table/i.test(msg)) return "الجداول موجودة بس صلاحياتها ناقصة (GRANT). شغّل أوامر الـ grant اللي في آخر ملف admin-panel.sql في Supabase، وبعدها اضغط «تحديث».";
  if (/permission denied|row-level security|violates row-level/i.test(msg)) return "قاعدة البيانات رفضت العملية (صلاحيات RLS). تأكد إن ملف admin-panel.sql اتنفّذ كامل.";
  if (/غير مصرح/.test(msg)) return "الجلسة مش مصرّح لها. اعمل تسجيل خروج ودخول تاني.";
  if (/failed to fetch|network/i.test(msg)) return "تعذر الاتصال بـ Supabase. جرّب تاني.";
  return msg || "حصل خطأ غير متوقع.";
}
async function logAction(action, target, details) {
  try {
    await sb.from("admin_log").insert({
      admin_email: (state.user && state.user.email) || null,
      action, target: target || null, details: details || null
    });
  } catch (e) { /* السجل مش حرج */ }
}

/* ---------- حقول الفورم ---------- */
function fieldHtml(prefix, f, val) {
  const v = val == null ? (f.def == null ? "" : f.def) : val;
  const req = f.req ? " required" : "";
  const id = `f-${prefix}-${f.key}`;
  let input;
  if (f.type === "textarea") {
    input = `<textarea id="${id}"${req}>${esc(v)}</textarea>`;
  } else if (f.type === "select") {
    input = `<select id="${id}"${req}>` + (f.opts || []).map(o =>
      `<option value="${esc(o.v)}"${String(o.v) === String(v) ? " selected" : ""}>${esc(o.t)}</option>`).join("") + `</select>`;
  } else if (f.type === "bool") {
    input = `<select id="${id}"><option value="true"${v === true || v === "true" ? " selected" : ""}>مفعّل</option><option value="false"${v === false || v === "false" ? " selected" : ""}>متوقف</option></select>`;
  } else if (f.type === "number") {
    input = `<input id="${id}" type="number" value="${esc(v)}"${req}>`;
  } else if (f.type === "checks") {
    const arr = Array.isArray(v) ? v : (typeof v === "string" && v ? v.split(",") : []);
    input = `<div id="${id}" style="display:flex;gap:16px;flex-wrap:wrap;padding:6px 0">` + (f.opts || []).map(o =>
      `<label style="display:inline-flex;align-items:center;gap:6px;font-weight:400;cursor:pointer"><input type="checkbox" value="${esc(o.v)}"${arr.indexOf(o.v) !== -1 ? " checked" : ""}> ${esc(o.t)}</label>`).join("") + `</div>`;
  } else {
    input = `<input id="${id}" type="${f.type === "url" ? "url" : "text"}" value="${esc(v)}"${req}${f.ph ? ` placeholder="${esc(f.ph)}"` : ""}>`;
  }
  return `<div class="${f.full ? "full" : ""}"><label for="${id}">${esc(f.label)}${f.req ? " *" : ""}</label>${input}${f.hint ? `<div class="smallmuted">${esc(f.hint)}</div>` : ""}</div>`;
}
function readForm(prefix, fields) {
  const out = {};
  fields.forEach(f => {
    const el = $(`f-${prefix}-${f.key}`);
    if (!el) return;
    if (f.type === "checks") {
      out[f.key] = [].slice.call(el.querySelectorAll("input[type=checkbox]")).filter(x => x.checked).map(x => x.value);
      return;
    }
    let v = el.value;
    if (f.type === "number") v = v === "" ? (f.def == null ? 0 : f.def) : Number(v);
    else if (f.type === "bool") v = v === "true";
    else if (typeof v === "string") v = v.trim();
    if (v === "" && !f.req) v = null;
    out[f.key] = v;
  });
  return out;
}

/* ---------- محرّك بسيط للإضافة والتعديل والحذف ---------- */
function mountCrud(cfg) {
  const p = cfg.prefix;
  const shell = document.createElement("section");
  shell.className = "card";
  shell.style.marginTop = cfg.top ? "16px" : "0";
  shell.innerHTML = `
    <div class="toolbar">
      <div><h2 style="margin:0">${esc(cfg.title)}</h2><div class="smallmuted">${cfg.subtitle || ""}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" id="${p}-add" type="button">+ إضافة</button>
        <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
      </div>
    </div>
    <div id="${p}-msg"></div>
    <div class="list-toolbar" id="${p}-filters"></div>
    <div class="result-row"><span class="result-count" id="${p}-count">جارٍ التحميل…</span><span class="smallmuted" id="${p}-hint"></span></div>
    <div id="${p}-list" class="list"><div class="empty">جارٍ التحميل…</div></div>`;
  cfg.container.appendChild(shell);

  const formCard = document.createElement("section");
  formCard.className = "card";
  formCard.style.marginTop = "16px";
  formCard.style.display = "none";
  formCard.innerHTML = `
    <div class="toolbar"><div><h2 style="margin:0" id="${p}-form-title">إضافة</h2>
      <div class="smallmuted">الحقول المعلّمة بـ * مطلوبة.</div></div></div>
    <form id="${p}-form">
      <div class="grid">${cfg.fields.map(f => fieldHtml(p, f)).join("")}</div>
      <div class="actions">
        <button class="btn" type="submit" id="${p}-save">حفظ</button>
        <button class="btn secondary" type="button" id="${p}-cancel">إلغاء</button>
      </div>
      <div id="${p}-form-msg"></div>
    </form>`;
  cfg.container.appendChild(formCard);

  const rows = [];
  let editing = null;

  const filterHost = $(`${p}-filters`);
  const filterState = {};
  if (cfg.filters && cfg.filters.length) {
    filterHost.innerHTML = cfg.filters.map(f => f.type === "search"
      ? `<input id="${p}-search" type="search" placeholder="${esc(f.ph || "بحث…")}">`
      : `<select id="${p}-filter-${f.key}"><option value="all">${esc(f.label)}</option>` +
        f.opts.map(o => `<option value="${esc(o.v)}">${esc(o.t)}</option>`).join("") + `</select>`).join("");
    const s = $(`${p}-search`);
    if (s) s.addEventListener("input", () => { filterState.q = s.value.trim(); render(); });
    (cfg.filters || []).filter(f => f.type !== "search").forEach(f => {
      const el = $(`${p}-filter-${f.key}`);
      if (el) el.addEventListener("change", () => { filterState[f.key] = el.value; render(); });
    });
  } else { filterHost.style.display = "none"; }

  function visible() {
    return rows.filter(item => {
      if (filterState.q) {
        const hay = (cfg.searchText ? cfg.searchText(item) : String(item.title || item.name || "")).toLowerCase();
        if (!hay.includes(filterState.q.toLowerCase())) return false;
      }
      for (const f of (cfg.filters || [])) {
        if (f.type === "search" || !f.key) continue;
        const v = filterState[f.key];
        if (v && v !== "all" && String(item[f.key] == null ? "" : item[f.key]) !== v) return false;
      }
      return true;
    });
  }
  function render() {
    const list = $(`${p}-list`);
    const items = visible();
    $(`${p}-count`).textContent = items.length ? `${num(items.length)} من ${num(rows.length)}` : "مفيش نتائج";
    if (!items.length) {
      list.innerHTML = `<div class="empty">${rows.length ? "مفيش نتائج مطابقة للفلتر." : (cfg.emptyText || "مفيش بيانات لسه. اضغط «إضافة» تبدأ.")}</div>`;
      return;
    }
    list.innerHTML = items.map(item => cfg.rowHtml(item)).join("");
  }
  async function load() {
    clearNote(`${p}-msg`);
    try {
      let q = sb.from(cfg.table).select("*");
      (cfg.orderBy || ["sort_order", "created_at"]).forEach(([col, asc]) => { q = q.order(col, { ascending: asc }); });
      const { data, error } = await q;
      if (error) throw error;
      rows.length = 0;
      (data || []).forEach(r => rows.push(r));
      render();
      if (cfg.afterLoad) cfg.afterLoad(rows, p);
    } catch (e) {
      $(`${p}-list`).innerHTML = `<div class="empty">مش قادر أقرا البيانات.</div>`;
      $(`${p}-count`).textContent = "لسه";
      note(`${p}-msg`, describe(e), "error");
    }
  }
  function openForm(item) {
    editing = item || null;
    $(`${p}-form-title`).textContent = item ? "تعديل" : "إضافة";
    cfg.fields.forEach(f => {
      const el = $(`f-${p}-${f.key}`);
      if (!el) return;
      const v = item ? item[f.key] : (f.def == null ? "" : f.def);
      el.value = v == null ? "" : (f.type === "bool" ? String(v) : v);
    });
    formCard.style.display = "";
    formCard.scrollIntoView({ behavior: "smooth", block: "center" });
    clearNote(`${p}-form-msg`);
  }
  function closeForm() { formCard.style.display = "none"; editing = null; clearNote(`${p}-form-msg`); }

  $(`${p}-add`).addEventListener("click", () => openForm(null));
  $(`${p}-cancel`).addEventListener("click", closeForm);
  $(`${p}-refresh`).addEventListener("click", load);
  $(`${p}-list`).addEventListener("click", async ev => {
    const btn = ev.target.closest("button[data-act]");
    if (!btn) return;
    const item = rows.find(r => String(r.id) === btn.dataset.id);
    if (!item) return;
    if (btn.dataset.act === "edit") { openForm(item); return; }
    if (btn.dataset.act === "del") {
      if (!confirm(`متأكد إنك عايز تحذف «${item.title || item.name || ""}»؟`)) return;
      btn.disabled = true;
      try {
        const { error } = await sb.from(cfg.table).delete().eq("id", item.id);
        if (error) throw error;
        toast("اتحذف");
        logAction(`حذف ${cfg.logName || cfg.table}`, item.title || item.name, { id: item.id });
        await load();
        if (cfg.afterChange) cfg.afterChange();
      } catch (e) { btn.disabled = false; note(`${p}-msg`, describe(e), "error"); }
    }
  });
  $(`${p}-form`).addEventListener("submit", async ev => {
    ev.preventDefault();
    const btn = $(`${p}-save`);
    btn.disabled = true;
    try {
      let payload = readForm(p, cfg.fields);
      if (cfg.beforeSave) payload = cfg.beforeSave(payload, editing);
      payload.updated_at = new Date().toISOString();
      if (editing) {
        const { error } = await sb.from(cfg.table).update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from(cfg.table).insert(payload);
        if (error) throw error;
      }
      toast(editing ? "اتحفظ التعديل" : "اتضاف");
      logAction(editing ? `تعديل ${cfg.logName || cfg.table}` : `إضافة ${cfg.logName || cfg.table}`, payload.title || payload.name || "", payload);
      closeForm();
      await load();
      if (cfg.afterChange) cfg.afterChange();
    } catch (e) {
      note(`${p}-form-msg`, describe(e), "error");
    } finally { btn.disabled = false; }
  });

  return { load, rows, openForm, render, prefix: p };
}

/* =================  المواد والدروس  ================= */
function mountContent(container) {
  const p = "ct";
  container.innerHTML = `
    <div class="stats-grid">
      <article class="stat-card"><span>المواد</span><strong id="${p}-cSubjects">—</strong><small>عدد المواد المسجلة</small></article>
      <article class="stat-card"><span>الفصول</span><strong id="${p}-cChapters">—</strong><small>كل الفصول على كل المواد</small></article>
      <article class="stat-card"><span>الدروس</span><strong id="${p}-cLessons">—</strong><small>كل الدروس</small></article>
    </div>
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">شجرة المحتوى</h2><div class="smallmuted">مادة ← فصل ← درس، وكل درس له صفحة شرح وصفحة مختصر وحالة ظهور.</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" id="${p}-add" type="button">+ إضافة</button>
          <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
        </div>
      </div>
      <div id="${p}-msg"></div>
      <div class="list-toolbar">
        <input id="${p}-search" type="search" placeholder="ابحث بالاسم أو رابط الصفحة…">
        <select id="${p}-kind"><option value="all">كل الأنواع</option><option value="subject">مواد</option><option value="chapter">فصول</option><option value="lesson">دروس</option></select>
        <select id="${p}-status"><option value="all">كل الحالات</option><option value="published">منشور</option><option value="soon">قريباً</option><option value="draft">مسودة</option></select>
        <button class="btn secondary" id="${p}-reset" type="button">مسح الفلتر</button>
      </div>
      <div class="result-row"><span class="result-count" id="${p}-count">جارٍ التحميل…</span><span class="smallmuted">الترتيب: مادة، بعدها فصولها، بعدها دروس كل فصل.</span></div>
      <div id="${p}-list" class="list"><div class="empty">جارٍ التحميل…</div></div>
    </section>
    <section class="card" id="${p}-form-card" style="margin-top:16px;display:none">
      <div class="toolbar"><div><h2 style="margin:0" id="${p}-form-title">إضافة عنصر</h2><div class="smallmuted">اختار النوع الأول، وبعدها اختار العنصر الأب.</div></div></div>
      <form id="${p}-form">
        <div class="grid">
          <div><label for="f-${p}-kind">النوع *</label>
            <select id="f-${p}-kind" required><option value="subject">مادة</option><option value="chapter">فصل</option><option value="lesson">درس</option></select></div>
          <div><label for="f-${p}-parent">تابع لـ</label><select id="f-${p}-parent"><option value="">بدون (مادة رئيسية)</option></select></div>
          <div class="full"><label for="f-${p}-title">الاسم *</label><input id="f-${p}-title" required></div>
          <div><label for="f-${p}-page_url">رابط صفحة الشرح</label><input id="f-${p}-page_url" type="text" placeholder="physics.html"></div>
          <div><label for="f-${p}-summary_url">رابط صفحة المختصر</label><input id="f-${p}-summary_url" type="text" placeholder="lesson1-summary.html"></div>
          <div class="full"><label>الشعبة</label>
            <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">
              <label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="f-${p}-t-sci_general" value="sci_general"> علمي عام</label>
              <label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="f-${p}-t-sci_azhar" value="sci_azhar"> علمي أزهر</label>
              <label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="f-${p}-t-lit_general" value="lit_general"> أدبي عام</label>
              <label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="f-${p}-t-lit_azhar" value="lit_azhar"> أدبي أزهر</label>
              <button class="btn secondary" type="button" id="f-${p}-t-all" style="padding:4px 12px">الكل</button>
            </div>
            <div class="smallmuted" id="f-${p}-t-hint">اختار شعبة واحدة أو أكتر.</div>
          </div>
          <div><label for="f-${p}-status">الحالة</label><select id="f-${p}-status"><option value="draft">مسودة</option><option value="published">منشور</option><option value="soon">قريباً</option></select></div>
          <div><label for="f-${p}-sort_order">الترتيب</label><input id="f-${p}-sort_order" type="number" value="0"></div>
          <div class="full"><label for="f-${p}-notes">ملاحظات</label><textarea id="f-${p}-notes" placeholder="ملاحظات داخلية مش بتظهر للزوار"></textarea></div>
        </div>
        <div class="actions"><button class="btn" type="submit" id="${p}-save">حفظ</button><button class="btn secondary" type="button" id="${p}-cancel">إلغاء</button></div>
        <div id="${p}-form-msg"></div>
      </form>
    </section>`;

  let rows = [];
  let editing = null;
  const F = ["kind", "parent_id", "title", "page_url", "summary_url", "track", "status", "sort_order", "notes"];

  const byId = id => rows.find(r => String(r.id) === String(id));
  const childrenOf = id => rows.filter(r => String(r.parent_id || "") === String(id || ""));
  const countIn = (subjectId) => {
    const chs = childrenOf(subjectId);
    let lessons = 0;
    chs.forEach(c => { lessons += childrenOf(c.id).length; });
    return { chapters: chs.length, lessons };
  };

  function badge(status, map) {
    const cls = status === "published" ? "badge visible" : (status === "soon" ? "pill" : "badge hidden-badge");
    return `<span class="${cls}">${esc(map[status] || status || "—")}</span>`;
  }
  function rowHtml(item, depth) {
    const kids = item.kind === "subject" ? countIn(item.id) : null;
    const pad = depth === 0 ? "0" : (depth === 1 ? "22px" : "44px");
    const icon = item.kind === "subject" ? "▤" : (item.kind === "chapter" ? "▸" : "·");
    const addNext = item.kind === "subject" ? `<button class="btn small secondary" data-act="add-child" data-id="${item.id}" type="button">+ فصل</button>`
      : (item.kind === "chapter" ? `<button class="btn small secondary" data-act="add-child" data-id="${item.id}" type="button">+ درس</button>` : "");
    return `<div style="background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:12px 13px;margin-inline-start:${pad}">
      <div class="ad-head">
        <span style="color:var(--gold)">${icon}</span>
        <h3 style="margin:0;font-size:14.5px">${esc(item.title)}</h3>
        ${badge(item.status, CSTATUS)}
        ${item.kind === "subject" ? `<span class="pill">${esc(TRACKS[item.track] || "الكل")}</span>` : ""}
        ${kids ? `<span class="pill">${num(kids.chapters)} فصل · ${num(kids.lessons)} درس</span>` : ""}
        <span class="pill">${item.kind === "subject" ? "مادة" : item.kind === "chapter" ? "فصل" : "درس"}</span>
      </div>
      ${item.page_url || item.summary_url ? `<div class="smallmuted" style="margin-top:6px;direction:ltr;text-align:right">${esc(item.page_url || "")}${item.summary_url ? " · " + esc(item.summary_url) : ""}</div>` : ""}
      <div class="ad-actions">
        ${addNext}
        <button class="btn small secondary" data-act="edit" data-id="${item.id}" type="button">تعديل</button>
        <button class="btn small danger" data-act="del" data-id="${item.id}" type="button">حذف</button>
      </div>
    </div>`;
  }

  function render() {
    const q = ($(`${p}-search`).value || "").trim().toLowerCase();
    const kind = $(`${p}-kind`).value;
    const status = $(`${p}-status`).value;
    const match = item => {
      if (kind !== "all" && item.kind !== kind) return false;
      if (status !== "all" && item.status !== status) return false;
      if (q) {
        const hay = `${item.title || ""} ${item.page_url || ""} ${item.summary_url || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };
    const list = $(`${p}-list`);
    const subjects = rows.filter(r => r.kind === "subject").sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const filtering = q || kind !== "all" || status !== "all";
    let html = "";
    if (filtering) {
      const flat = rows.filter(match);
      html = flat.length ? flat.map(r => rowHtml(r, r.kind === "subject" ? 0 : (r.kind === "chapter" ? 1 : 2))).join("")
        : `<div class="empty">مفيش نتائج مطابقة للفلتر.</div>`;
      $(`${p}-count`).textContent = `${num(flat.length)} من ${num(rows.length)}`;
    } else if (!rows.length) {
      html = `<div class="empty">مفيش محتوى مسجّل لسه. اضغط «+ إضافة» وابدأ بمادة.</div>`;
      $(`${p}-count`).textContent = "مفيش بيانات";
    } else {
      subjects.forEach(s => {
        html += rowHtml(s, 0);
        const chs = childrenOf(s.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
        chs.forEach(c => {
          html += rowHtml(c, 1);
          childrenOf(c.id).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).forEach(l => { html += rowHtml(l, 2); });
        });
      });
      const orphans = rows.filter(r => r.kind !== "subject" && !byId(r.parent_id));
      orphans.forEach(o => { html += rowHtml(o, 1); });
      $(`${p}-count`).textContent = `${num(rows.length)} عنصر`;
    }
    list.innerHTML = html;
    const c = { subject: 0, chapter: 0, lesson: 0 };
    rows.forEach(r => { if (c[r.kind] != null) c[r.kind]++; });
    $(`${p}-cSubjects`).textContent = num(c.subject);
    $(`${p}-cChapters`).textContent = num(c.chapter);
    $(`${p}-cLessons`).textContent = num(c.lesson);
  }

  function fillParents(kind, selected) {
    const sel = $(`f-${p}-parent`);
    const opts = kind === "chapter" ? rows.filter(r => r.kind === "subject")
      : (kind === "lesson" ? rows.filter(r => r.kind === "chapter") : []);
    sel.innerHTML = `<option value="">${kind === "subject" ? "بدون (مادة رئيسية)" : (kind === "chapter" ? "اختار المادة" : "اختار الفصل")}</option>` +
      opts.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).map(o =>
        `<option value="${o.id}"${String(o.id) === String(selected || "") ? " selected" : ""}>${esc(o.title)}${o.kind === "chapter" ? " — " + esc((byId(o.parent_id) || {}).title || "") : ""}</option>`).join("");
    sel.disabled = kind === "subject";
  }

  async function load() {
    note(`${p}-msg`, "");
    try {
      const { data, error } = await sb.from("content_items").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true });
      if (error) throw error;
      rows = data || [];
      render();
    } catch (e) {
      $(`${p}-list`).innerHTML = `<div class="empty">مش قادر أقرا المحتوى.</div>`;
      $(`${p}-count`).textContent = "لسه";
      note(`${p}-msg`, describe(e), "error");
    }
  }

  const TRACK_BOXES = ["sci_general", "sci_azhar", "lit_general", "lit_azhar"];
  const trackBoxesEl = () => TRACK_BOXES.map(t => $(`f-${p}-t-${t}`)).filter(Boolean);
  function setTrackBoxes(value) {
    const raw = String(value || "both").trim().toLowerCase();
    let list;
    if (!raw || raw === "both" || raw === "all") list = TRACK_BOXES.slice();
    else if (raw === "sci") list = ["sci_general", "sci_azhar"];
    else if (raw === "lit") list = ["lit_general", "lit_azhar"];
    else list = raw.split(/[\s,]+/).filter(t => TRACK_BOXES.indexOf(t) !== -1);
    if (!list.length) list = TRACK_BOXES.slice();
    trackBoxesEl().forEach(b => { b.checked = list.indexOf(b.value) !== -1; });
  }
  function readTrackBoxes() {
    const list = trackBoxesEl().filter(b => b.checked).map(b => b.value);
    if (!list.length || list.length === TRACK_BOXES.length) return "both";
    return list.join(" ");
  }

  function openForm(item, presetKind, presetParent) {
    editing = item || null;
    const kind = item ? item.kind : (presetKind || "subject");
    $(`${p}-form-title`).textContent = item ? "تعديل عنصر" : "إضافة عنصر";
    $(`f-${p}-kind`).value = kind;
    fillParents(kind, item ? item.parent_id : presetParent);
    $(`f-${p}-title`).value = item ? item.title || "" : "";
    $(`f-${p}-page_url`).value = item ? item.page_url || "" : "";
    $(`f-${p}-summary_url`).value = item ? item.summary_url || "" : "";
    setTrackBoxes(item && item.track);
    $(`f-${p}-status`).value = (item && item.status) || "draft";
    $(`f-${p}-sort_order`).value = item ? (item.sort_order || 0) : 0;
    $(`f-${p}-notes`).value = item ? item.notes || "" : "";
    $(`${p}-form-card`).style.display = "";
    $(`${p}-form-card`).scrollIntoView({ behavior: "smooth", block: "center" });
    note(`${p}-form-msg`, "");
  }
  function closeForm() { $(`${p}-form-card`).style.display = "none"; editing = null; note(`${p}-form-msg`, ""); }

  $(`f-${p}-kind`).addEventListener("change", () => fillParents($(`f-${p}-kind`).value, ""));
  $(`${p}-add`).addEventListener("click", () => openForm(null));
  $(`${p}-cancel`).addEventListener("click", closeForm);
  $(`${p}-refresh`).addEventListener("click", load);
  [`${p}-search`, `${p}-kind`, `${p}-status`].forEach(id => $(id).addEventListener("input", render));
  [`${p}-kind`, `${p}-status`].forEach(id => $(id).addEventListener("change", render));
  $(`${p}-reset`).addEventListener("click", () => {
    $(`${p}-search`).value = ""; $(`${p}-kind`).value = "all"; $(`${p}-status`).value = "all"; render();
  });
  $(`${p}-list`).addEventListener("click", async ev => {
    const btn = ev.target.closest("button[data-act]");
    if (!btn) return;
    const item = byId(btn.dataset.id);
    if (!item) return;
    const act = btn.dataset.act;
    if (act === "edit") return openForm(item);
    if (act === "add-child") return openForm(null, item.kind === "subject" ? "chapter" : "lesson", item.id);
    if (act === "del") {
      const kids = item.kind === "subject" ? countIn(item.id) : { chapters: 0, lessons: childrenOf(item.id).length };
      const warn = (kids.chapters || kids.lessons) ? `\nهيتحذف معاه ${kids.chapters} فصل و${kids.lessons} درس.` : "";
      if (!confirm(`متأكد إنك عايز تحذف «${item.title}»؟${warn}`)) return;
      btn.disabled = true;
      try {
        const { error } = await sb.from("content_items").delete().eq("id", item.id);
        if (error) throw error;
        toast("اتحذف");
        logAction("حذف عنصر محتوى", item.title, { id: item.id, kind: item.kind });
        await load();
      } catch (e) { btn.disabled = false; note(`${p}-msg`, describe(e), "error"); }
    }
  });
  const allTracksBtn = $(`f-${p}-t-all`);
  if (allTracksBtn) allTracksBtn.addEventListener("click", () => setTrackBoxes("both"));

  $(`${p}-form`).addEventListener("submit", async ev => {
    ev.preventDefault();
    const btn = $(`${p}-save`);
    btn.disabled = true;
    const kind = $(`f-${p}-kind`).value;
    const payload = {
      kind,
      parent_id: kind === "subject" ? null : ($(`f-${p}-parent`).value || null),
      title: $(`f-${p}-title`).value.trim(),
      page_url: $(`f-${p}-page_url`).value.trim() || null,
      summary_url: $(`f-${p}-summary_url`).value.trim() || null,
      track: readTrackBoxes(),
      status: $(`f-${p}-status`).value,
      sort_order: Number($(`f-${p}-sort_order`).value || 0),
      notes: $(`f-${p}-notes`).value.trim() || null,
      updated_at: new Date().toISOString()
    };
    if ([payload.page_url, payload.summary_url].some(url => url && !safeContentLink(url))) {
      note(`${p}-form-msg`, "اكتب مسار صفحة من الموقع أو رابط يبدأ بـ https://.", "error");
      btn.disabled = false; return;
    }
    if (kind !== "subject" && !payload.parent_id) {
      note(`${p}-form-msg`, kind === "chapter" ? "اختار المادة اللي الفصل تابع لها." : "اختار الفصل اللي الدرس تابع له.", "error");
      btn.disabled = false; return;
    }
    try {
      if (editing) {
        const { error } = await sb.from("content_items").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from("content_items").insert(payload);
        if (error) throw error;
      }
      toast(editing ? "اتحفظ التعديل" : "اتضاف");
      logAction(editing ? "تعديل عنصر محتوى" : "إضافة عنصر محتوى", payload.title, payload);
      closeForm();
      await load();
    } catch (e) { note(`${p}-form-msg`, describe(e), "error"); }
    finally { btn.disabled = false; }
  });

  load();
  return { load };
}

/* =================  المدرسون والسناتر  ================= */
function mountTeachers(container) {
  container.innerHTML = `
    <section class="card">
      <div class="toolbar"><div><h2 style="margin:0">المدرسون والسناتر</h2><div class="smallmuted">المدخلات اللي حالتها «ظاهر» بتظهر للطلاب في الدليل العام.</div></div><a class="btn secondary" href="teachers.html" target="_blank" rel="noopener">افتح دليل الطلاب ↗</a></div>
      <div class="tabs"><button class="tab active" data-ttab="teachers" type="button">المدرسون</button><button class="tab" data-ttab="centers" type="button">السناتر</button></div>
      <div class="notice">«ظاهر» ينشر بيانات التواصل في الدليل العام. انشر فقط بيانات التواصل المسموح تعرضها للطلاب. «مخفي» يفضل في اللوحة.</div>
    </section>
    <div id="tt-teachers-host"></div>
    <div id="tt-centers-host" style="display:none"></div>`;

  const rowBadge = status => `<span class="${status === "published" ? "badge visible" : "badge hidden-badge"}">${esc(VSTATUS[status] || "مخفي")}</span>`;

  const tchCrud = mountCrud({
    container: $("tt-teachers-host"), prefix: "tch", table: "teachers", title: "المدرسون", logName: "مدرس",
    subtitle: "الاسم، المادة، الصفوف، التليفون، المنطقة، السنتر، وحالة الظهور.",
    orderBy: [["sort_order", true], ["created_at", true]],
    filters: [
      { type: "search", ph: "ابحث بالاسم أو المادة أو التليفون…" },
      { key: "status", label: "كل الحالات", opts: [{ v: "published", t: "ظاهر" }, { v: "hidden", t: "مخفي" }] }
    ],
    searchText: it => `${it.name || ""} ${it.subject || ""} ${it.phone || ""} ${it.area || ""}`,
    emptyText: "مفيش مدرسين مسجّلين لسه.",
    fields: [
      { key: "name", label: "اسم المدرس", req: true },
      { key: "subject", label: "المادة" },
      { key: "grades", label: "الصفوف", type: "checks", hint: "لو مكتبتش حاجة، المدرس بيظهر لكل الصفوف.",
        opts: [{ v: "g1", t: "أولى ثانوي" }, { v: "g2", t: "تانية ثانوي" }, { v: "g3", t: "تالتة ثانوي" }] },
      { key: "phone", label: "التليفون", ph: "01xxxxxxxxx" },
      { key: "whatsapp", label: "واتساب", ph: "01xxxxxxxxx" },
      { key: "area", label: "المنطقة" },
      { key: "center_name", label: "السنتر" },
      { key: "image_url", label: "رابط الصورة", ph: "https://…" },
      { key: "status", label: "الحالة", type: "select", opts: [{ v: "hidden", t: "مخفي" }, { v: "published", t: "ظاهر" }], def: "hidden" },
      { key: "sort_order", label: "الترتيب", type: "number", def: 0 },
      { key: "bio", label: "نبذة", type: "textarea", full: true }
    ],
    rowHtml: it => `<div style="background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:13px">
      <div class="ad-head"><h3 style="margin:0;font-size:15px">${esc(it.name)}</h3>${rowBadge(it.status)}
        ${it.subject ? `<span class="pill">${esc(it.subject)}</span>` : ""}${it.area ? `<span class="pill">${esc(it.area)}</span>` : ""}${(Array.isArray(it.grades) ? it.grades : []).map(g => `<span class="pill">${esc({ g1: "أولى", g2: "تانية", g3: "تالتة" }[g] || g)}</span>`).join("")}</div>
      <div class="smallmuted" style="margin-top:6px">${it.phone ? "ت: " + esc(it.phone) : ""}${it.center_name ? " · " + esc(it.center_name) : ""}</div>
      <div class="ad-actions"><button class="btn small secondary" data-act="edit" data-id="${it.id}" type="button">تعديل</button>
        <button class="btn small danger" data-act="del" data-id="${it.id}" type="button">حذف</button></div>
    </div>`
  });

  const ctrCrud = mountCrud({
    container: $("tt-centers-host"), prefix: "ctr", table: "centers", title: "السناتر", logName: "سنتر",
    subtitle: "اسم السنتر، المنطقة، العنوان، التليفون، واللوكيشن.",
    orderBy: [["sort_order", true], ["created_at", true]],
    filters: [
      { type: "search", ph: "ابحث بالاسم أو المنطقة…" },
      { key: "status", label: "كل الحالات", opts: [{ v: "published", t: "ظاهر" }, { v: "hidden", t: "مخفي" }] }
    ],
    searchText: it => `${it.name || ""} ${it.area || ""} ${it.address || ""}`,
    emptyText: "مفيش سناتر مسجّلة لسه.",
    fields: [
      { key: "name", label: "اسم السنتر", req: true },
      { key: "area", label: "المنطقة" },
      { key: "phone", label: "التليفون", ph: "01xxxxxxxxx" },
      { key: "map_url", label: "رابط اللوكيشن", ph: "https://maps…" },
      { key: "address", label: "العنوان", full: true },
      { key: "status", label: "الحالة", type: "select", opts: [{ v: "hidden", t: "مخفي" }, { v: "published", t: "ظاهر" }], def: "hidden" },
      { key: "sort_order", label: "الترتيب", type: "number", def: 0 },
      { key: "notes", label: "ملاحظات داخلية", type: "textarea", full: true }
    ],
    rowHtml: it => `<div style="background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:13px">
      <div class="ad-head"><h3 style="margin:0;font-size:15px">${esc(it.name)}</h3>${rowBadge(it.status)}
        ${it.area ? `<span class="pill">${esc(it.area)}</span>` : ""}</div>
      <div class="smallmuted" style="margin-top:6px">${it.address ? esc(it.address) : ""}${it.phone ? " · ت: " + esc(it.phone) : ""}</div>
      <div class="ad-actions"><button class="btn small secondary" data-act="edit" data-id="${it.id}" type="button">تعديل</button>
        <button class="btn small danger" data-act="del" data-id="${it.id}" type="button">حذف</button></div>
    </div>`
  });

  container.querySelectorAll("[data-ttab]").forEach(btn => btn.addEventListener("click", () => {
    container.querySelectorAll("[data-ttab]").forEach(b => b.classList.toggle("active", b === btn));
    $("tt-teachers-host").style.display = btn.dataset.ttab === "teachers" ? "" : "none";
    $("tt-centers-host").style.display = btn.dataset.ttab === "centers" ? "" : "none";
    if (btn.dataset.ttab === "centers") ctrCrud.load(); else tchCrud.load();
  }));
  return { load: function () { tchCrud.load(); ctrCrud.load(); } };
}

/* =================  الاختبارات والأسئلة  ================= */
function mountQuizzes(container) {
  const p = "qz";
  container.innerHTML = `
    <div class="stats-grid">
      <article class="stat-card"><span>الاختبارات</span><strong id="${p}-cSets">—</strong><small>كل بنوك الأسئلة</small></article>
      <article class="stat-card"><span>الأسئلة</span><strong id="${p}-cQuestions">—</strong><small>كل الأسئلة المسجلة</small></article>
      <article class="stat-card"><span>الاختبار المفتوح</span><strong id="${p}-cCurrent" style="font-size:16px">—</strong><small>اللي بتضيف عليه أسئلة دلوقتي</small></article>
    </div>
    <section class="card">
      <div class="toolbar"><div><h2 style="margin:0">بنوك الأسئلة والاختبارات</h2><div class="smallmuted">اعمل اختبار، وبعدها اختاره تحت عشان تضيف له أسئلته.</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="${p}-addSet" type="button">+ اختبار جديد</button><button class="btn secondary" id="${p}-refresh" type="button">تحديث</button></div></div>
      <div id="${p}-msg"></div>
      <div id="${p}-sets" class="list"><div class="empty">جارٍ التحميل…</div></div>
    </section>
    <section class="card" id="${p}-setFormCard" style="margin-top:16px;display:none">
      <div class="toolbar"><h2 style="margin:0" id="${p}-setFormTitle">اختبار جديد</h2></div>
      <form id="${p}-setForm"><div class="grid">
        <div class="full"><label for="f-${p}-title">اسم الاختبار *</label><input id="f-${p}-title" required></div>
        <div><label for="f-${p}-subject">المادة</label><input id="f-${p}-subject"></div>
        <div><label for="f-${p}-chapter">الفصل</label><input id="f-${p}-chapter"></div>
        <div><label for="f-${p}-status">الحالة</label><select id="f-${p}-status"><option value="draft">مسودة</option><option value="published">منشور</option></select></div>
        <div><label for="f-${p}-sort_order">الترتيب</label><input id="f-${p}-sort_order" type="number" value="0"></div>
        <div class="full"><label for="f-${p}-description">وصف</label><textarea id="f-${p}-description"></textarea></div>
      </div>
      <div class="actions"><button class="btn" type="submit">حفظ الاختبار</button><button class="btn secondary" type="button" id="${p}-setCancel">إلغاء</button></div>
      <div id="${p}-setMsg"></div></form>
    </section>
    <section class="card" id="${p}-qCard" style="margin-top:16px;display:none">
      <div class="toolbar"><div><h2 style="margin:0" id="${p}-qTitle">أسئلة الاختبار</h2><div class="smallmuted">اختيار من متعدد أو سؤال مقالي، مع الإجابة الصحيحة والدرجة.</div></div>
        <button class="btn" id="${p}-addQ" type="button">+ سؤال</button></div>
      <div id="${p}-qMsg"></div>
      <div id="${p}-qList" class="list"></div>
      <form id="${p}-qForm" style="display:none;margin-top:16px">
        <div class="grid">
          <div><label for="f-${p}-qtype">نوع السؤال</label><select id="f-${p}-qtype"><option value="mcq">اختيار من متعدد</option><option value="essay">مقالي</option></select></div>
          <div><label for="f-${p}-qpoints">الدرجة</label><input id="f-${p}-qpoints" type="number" step="0.25" value="1"></div>
          <div class="full"><label for="f-${p}-qprompt">نص السؤال *</label><textarea id="f-${p}-qprompt" required></textarea></div>
          <div class="full" id="${p}-optsWrap"><label>الاختيارات (علّم الصح على الإجابة الصحيحة)</label>
            <div class="grid">${[0, 1, 2, 3].map(i => `<div><div style="display:flex;gap:8px;align-items:center"><input type="radio" name="${p}-correct" value="${i}" style="width:18px;flex:0 0 auto" id="f-${p}-correct${i}" aria-label="الاختيار ${i + 1} هو الإجابة الصحيحة"><input id="f-${p}-opt${i}" placeholder="اختيار ${i + 1}" aria-label="نص الاختيار ${i + 1}"></div></div>`).join("")}</div>
          </div>
          <div class="full" id="${p}-answerWrap" style="display:none"><label for="f-${p}-qanswer">الإجابة النموذجية</label><textarea id="f-${p}-qanswer"></textarea></div>
          <div class="full"><label for="f-${p}-qexp">تفسير الإجابة (داخل اللوحة)</label><textarea id="f-${p}-qexp"></textarea></div>
        </div>
        <div class="actions"><button class="btn" type="submit">حفظ السؤال</button><button class="btn secondary" type="button" id="${p}-qCancel">إلغاء</button></div>
        <div id="${p}-qFormMsg"></div>
      </form>
    </section>`;

  let sets = [], questions = [], currentSet = null, editingQ = null;
  const activeSet = () => sets.find(s => String(s.id) === String(currentSet));

  function renderSets() {
    const host = $(`${p}-sets`);
    $(`${p}-cSets`).textContent = num(sets.length);
    const cur = activeSet();
    $(`${p}-cCurrent`).textContent = cur ? cur.title : "—";
    if (!sets.length) { host.innerHTML = `<div class="empty">مفيش اختبارات لسه. اضغط «+ اختبار جديد».</div>`; return; }
    host.innerHTML = sets.map(s => {
      const count = questions.filter(q => String(q.set_id) === String(s.id)).length;
      const active = String(s.id) === String(currentSet);
      return `<div style="background:var(--card2);border:1px solid ${active ? "var(--gold)" : "var(--line)"};border-radius:14px;padding:13px">
        <div class="ad-head"><h3 style="margin:0;font-size:15px">${esc(s.title)}</h3>
          <span class="${s.status === "published" ? "badge visible" : "badge hidden-badge"}">${s.status === "published" ? "منشور" : "مسودة"}</span>
          ${s.subject ? `<span class="pill">${esc(s.subject)}</span>` : ""}${s.chapter ? `<span class="pill">${esc(s.chapter)}</span>` : ""}
          <span class="pill">${num(count)} سؤال</span>${active ? `<span class="pill on">مفتوح</span>` : ""}</div>
        <div class="ad-actions">
          <button class="btn small" data-act="open" data-id="${s.id}" type="button">إدارة الأسئلة</button>
          <button class="btn small secondary" data-act="edit" data-id="${s.id}" type="button">تعديل</button>
          <button class="btn small danger" data-act="del" data-id="${s.id}" type="button">حذف</button>
        </div></div>`;
    }).join("");
  }

  function renderQuestions() {
    const host = $(`${p}-qList`);
    $(`${p}-cQuestions`).textContent = num(questions.length);
    const list = questions.filter(q => String(q.set_id) === String(currentSet));
    if (!list.length) { host.innerHTML = `<div class="empty">الاختبار ده لسه مفيش فيه أسئلة.</div>`; return; }
    host.innerHTML = list.map((q, i) => {
      const opts = Array.isArray(q.options) ? q.options : [];
      return `<div style="background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:13px">
        <div class="ad-head"><span class="pill">${num(i + 1)}</span>
          <span class="pill">${q.type === "essay" ? "مقالي" : "اختيار من متعدد"}</span>
          <span class="pill">${num(q.points)} درجة</span></div>
        <p style="margin:8px 0 0;font-size:13.5px;white-space:pre-wrap;unicode-bidi:plaintext">${esc(q.prompt)}</p>
        ${opts.length ? `<div class="smallmuted" style="margin-top:6px;unicode-bidi:plaintext">${opts.map((o, oi) => `${oi === q.correct_index ? "✔ " : "• "}${esc(o)}`).join("<br>")}</div>` : ""}
        <div class="ad-actions"><button class="btn small secondary" data-act="qedit" data-id="${q.id}" type="button">تعديل</button>
          <button class="btn small danger" data-act="qdel" data-id="${q.id}" type="button">حذف</button></div>
      </div>`;
    }).join("");
  }

  async function load() {
    try {
      const [s1, s2] = await Promise.all([
        sb.from("quiz_sets").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true }),
        sb.from("questions").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: true })
      ]);
      if (s1.error) throw s1.error;
      if (s2.error) throw s2.error;
      sets = s1.data || [];
      questions = s2.data || [];
      if (currentSet && !activeSet()) currentSet = null;
      renderSets();
      if (currentSet) { $(`${p}-qCard`).style.display = ""; $(`${p}-qTitle`).textContent = "أسئلة: " + (activeSet() || {}).title; renderQuestions(); }
      else { $(`${p}-qCard`).style.display = "none"; $(`${p}-cQuestions`).textContent = num(questions.length); }
    } catch (e) {
      $(`${p}-sets`).innerHTML = `<div class="empty">مش قادر أقرا الاختبارات.</div>`;
      note(`${p}-msg`, describe(e), "error");
    }
  }

  $(`${p}-addSet`).addEventListener("click", () => {
    $(`${p}-setFormTitle`).textContent = "اختبار جديد";
    $(`${p}-setForm`).dataset.id = "";
    [`title`, `subject`, `chapter`, `description`].forEach(k => { $(`f-${p}-${k}`).value = ""; });
    $(`f-${p}-status`).value = "draft"; $(`f-${p}-sort_order`).value = 0;
    $(`${p}-setFormCard`).style.display = "";
    $(`${p}-setFormCard`).scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $(`${p}-setCancel`).addEventListener("click", () => { $(`${p}-setFormCard`).style.display = "none"; });
  $(`${p}-refresh`).addEventListener("click", load);
  $(`${p}-setForm`).addEventListener("submit", async ev => {
    ev.preventDefault();
    const id = $(`${p}-setForm`).dataset.id;
    const payload = {
      title: $(`f-${p}-title`).value.trim(), subject: $(`f-${p}-subject`).value.trim() || null,
      chapter: $(`f-${p}-chapter`).value.trim() || null, description: $(`f-${p}-description`).value.trim() || null,
      status: $(`f-${p}-status`).value, sort_order: Number($(`f-${p}-sort_order`).value || 0),
      updated_at: new Date().toISOString()
    };
    try {
      const res = id ? await sb.from("quiz_sets").update(payload).eq("id", id) : await sb.from("quiz_sets").insert(payload);
      if (res.error) throw res.error;
      toast(id ? "اتحفظ التعديل" : "اتضاف الاختبار");
      logAction(id ? "تعديل اختبار" : "إضافة اختبار", payload.title, payload);
      $(`${p}-setFormCard`).style.display = "none";
      await load();
    } catch (e) { note(`${p}-setMsg`, describe(e), "error"); }
  });
  $(`${p}-sets`).addEventListener("click", async ev => {
    const btn = ev.target.closest("button[data-act]");
    if (!btn) return;
    const s = sets.find(x => String(x.id) === btn.dataset.id);
    if (!s) return;
    if (btn.dataset.act === "open") {
      currentSet = s.id;
      renderSets();
      $(`${p}-qCard`).style.display = "";
      $(`${p}-qTitle`).textContent = "أسئلة: " + s.title;
      renderQuestions();
      $(`${p}-qCard`).scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (btn.dataset.act === "edit") {
      $(`${p}-setFormTitle`).textContent = "تعديل اختبار";
      $(`${p}-setForm`).dataset.id = s.id;
      $(`f-${p}-title`).value = s.title || ""; $(`f-${p}-subject`).value = s.subject || "";
      $(`f-${p}-chapter`).value = s.chapter || ""; $(`f-${p}-description`).value = s.description || "";
      $(`f-${p}-status`).value = s.status || "draft"; $(`f-${p}-sort_order`).value = s.sort_order || 0;
      $(`${p}-setFormCard`).style.display = "";
      $(`${p}-setFormCard`).scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (btn.dataset.act === "del") {
      if (!confirm(`هتحذف اختبار «${s.title}» وكل أسئلته. متأكد؟`)) return;
      btn.disabled = true;
      try {
        const { error } = await sb.from("quiz_sets").delete().eq("id", s.id);
        if (error) throw error;
        toast("اتحذف"); logAction("حذف اختبار", s.title, { id: s.id });
        if (String(currentSet) === String(s.id)) currentSet = null;
        await load();
      } catch (e) { btn.disabled = false; note(`${p}-msg`, describe(e), "error"); }
    }
  });

  function syncQType() {
    const essay = $(`f-${p}-qtype`).value === "essay";
    $(`${p}-optsWrap`).style.display = essay ? "none" : "";
    $(`${p}-answerWrap`).style.display = essay ? "" : "none";
  }
  $(`f-${p}-qtype`).addEventListener("change", syncQType);
  $(`${p}-addQ`).addEventListener("click", () => {
    editingQ = null;
    $(`f-${p}-qtype`).value = "mcq"; syncQType();
    $(`f-${p}-qprompt`).value = ""; $(`f-${p}-qanswer`).value = ""; $(`f-${p}-qexp`).value = "";
    $(`f-${p}-qpoints`).value = 1;
    [0, 1, 2, 3].forEach(i => { $(`f-${p}-opt${i}`).value = ""; $(`f-${p}-correct${i}`).checked = false; });
    $(`${p}-qForm`).style.display = "";
    $(`${p}-qForm`).scrollIntoView({ behavior: "smooth", block: "center" });
    note(`${p}-qFormMsg`, "");
  });
  $(`${p}-qCancel`).addEventListener("click", () => { $(`${p}-qForm`).style.display = "none"; editingQ = null; });
  $(`${p}-qList`).addEventListener("click", async ev => {
    const btn = ev.target.closest("button[data-act]");
    if (!btn) return;
    const q = questions.find(x => String(x.id) === btn.dataset.id);
    if (!q) return;
    if (btn.dataset.act === "qedit") {
      editingQ = q;
      $(`f-${p}-qtype`).value = q.type || "mcq"; syncQType();
      $(`f-${p}-qprompt`).value = q.prompt || "";
      const opts = Array.isArray(q.options) ? q.options : [];
      [0, 1, 2, 3].forEach(i => { $(`f-${p}-opt${i}`).value = opts[i] || ""; $(`f-${p}-correct${i}`).checked = q.correct_index != null && Number(q.correct_index) === i; });
      $(`f-${p}-qanswer`).value = q.answer_text || ""; $(`f-${p}-qexp`).value = q.explanation || "";
      $(`f-${p}-qpoints`).value = q.points == null ? 1 : q.points;
      $(`${p}-qForm`).style.display = "";
      $(`${p}-qForm`).scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (btn.dataset.act === "qdel") {
      if (!confirm("هتحذف السؤال ده؟")) return;
      btn.disabled = true;
      try {
        const { error } = await sb.from("questions").delete().eq("id", q.id);
        if (error) throw error;
        toast("اتحذف"); logAction("حذف سؤال", (q.prompt || "").slice(0, 60), { id: q.id });
        await load();
      } catch (e) { btn.disabled = false; note(`${p}-qMsg`, describe(e), "error"); }
    }
  });
  $(`${p}-qForm`).addEventListener("submit", async ev => {
    ev.preventDefault();
    const type = $(`f-${p}-qtype`).value;
    const entries = [0, 1, 2, 3]
      .map(slot => ({ slot, text: $(`f-${p}-opt${slot}`).value.trim() }))
      .filter(option => option.text);
    const checked = document.querySelector(`input[name="${p}-correct"]:checked`);
    const correct = checked ? entries.findIndex(option => option.slot === Number(checked.value)) : -1;
    if (type === "mcq" && entries.length < 2) { note(`${p}-qFormMsg`, "اكتب اختيارين على الأقل.", "error"); return; }
    if (type === "mcq" && correct < 0) { note(`${p}-qFormMsg`, "اختار الإجابة الصحيحة من الاختيارات المكتوبة.", "error"); return; }
    const payload = {
      set_id: currentSet, type,
      prompt: $(`f-${p}-qprompt`).value.trim(),
      options: type === "mcq" ? entries.map(option => option.text) : null,
      correct_index: type === "mcq" ? correct : null,
      answer_text: type === "essay" ? ($(`f-${p}-qanswer`).value.trim() || null) : null,
      explanation: $(`f-${p}-qexp`).value.trim() || null,
      points: Number($(`f-${p}-qpoints`).value || 1),
      sort_order: editingQ ? (editingQ.sort_order || 0) : questions.filter(q => String(q.set_id) === String(currentSet)).length,
      updated_at: new Date().toISOString()
    };
    try {
      const res = editingQ ? await sb.from("questions").update(payload).eq("id", editingQ.id) : await sb.from("questions").insert(payload);
      if (res.error) throw res.error;
      toast(editingQ ? "اتحفظ السؤال" : "اتضاف السؤال");
      logAction(editingQ ? "تعديل سؤال" : "إضافة سؤال", payload.prompt.slice(0, 60), { set: currentSet });
      $(`${p}-qForm`).style.display = "none"; editingQ = null;
      await load();
    } catch (e) { note(`${p}-qFormMsg`, describe(e), "error"); }
  });

  syncQType();
  load();
  return { load: load };
}

/* =================  إعدادات الموقع  ================= */
function mountSettings(container) {
  const p = "st";
  const existing = Array.from(container.children);
  container.innerHTML = "";
  const formCard = document.createElement("section");
  formCard.className = "card";
  formCard.innerHTML = `
    <div class="toolbar"><div><h2 style="margin:0">إعدادات عامة</h2><div class="smallmuted">بتتحفظ في جدول site_settings في Supabase.</div></div>
      <button class="btn secondary" id="${p}-reload" type="button">إعادة التحميل</button></div>
    <div id="${p}-msg"></div>
    <form id="${p}-form"><div class="grid">
      <div><label for="f-${p}-site_name">اسم المنصة على الرئيسية</label><input id="f-${p}-site_name" placeholder="مذكرة"></div>
      <div><label for="f-${p}-tagline">الوصف المختصر على الرئيسية</label><input id="f-${p}-tagline" placeholder="منصة المذاكرة للمرحلة الثانوية"></div>
      <div><label for="f-${p}-default_theme">المظهر للزائر الجديد</label><select id="f-${p}-default_theme"><option value="light">فاتح</option><option value="dark">غامق</option></select></div>
      <div><label for="f-${p}-default_lang">اللغة للزائر الجديد</label><select id="f-${p}-default_lang"><option value="ar">عربي</option><option value="en">English</option></select></div>
      <div><label for="f-${p}-ads_enabled">الإعلانات</label><select id="f-${p}-ads_enabled"><option value="true">شغالة</option><option value="false">متوقفة</option></select></div>
      <div><label for="f-${p}-maintenance_mode">وضع الصيانة</label><select id="f-${p}-maintenance_mode"><option value="false">الموقع شغال</option><option value="true">الموقع تحت الصيانة</option></select></div>
      <div class="full"><label for="f-${p}-contact_whatsapp">رقم التواصل (واتساب، غير مطبّق على الموقع)</label><input id="f-${p}-contact_whatsapp" placeholder="2010xxxxxxxx"></div>
      <div class="full"><label for="f-${p}-welcome_message">رسالة الترحيب للزائر الجديد على الرئيسية</label><textarea id="f-${p}-welcome_message" placeholder="الرسالة اللي بتظهر أول مرة الزائر يفتح الموقع"></textarea></div>
    </div>
    <div class="actions"><button class="btn" type="submit" id="${p}-save">حفظ الإعدادات</button></div>
    <div id="${p}-formMsg"></div></form>
    <p class="smallmuted" style="margin-top:12px">التعديلات بتظهر عند فتح الصفحة أو تحديثها. اللغة والمظهر الافتراضيين ما بيغيروش اختيارات الطالب المحفوظة. الصيانة بتعرض الشاشة للزوار، ومتصفح الأدمن يقدر يفتح الصفحات بنفسه. رقم واتساب لا يظهر للزوار.</p>`;
  container.appendChild(formCard);
  existing.filter(n => !n.querySelector(".future-tag") && !n.classList.contains("future-card")).forEach(n => container.appendChild(n));

  const F = ["site_name", "tagline", "welcome_message", "default_theme", "default_lang", "ads_enabled", "contact_whatsapp", "maintenance_mode"];
  async function load() {
    note(`${p}-msg`, "");
    try {
      const { data, error } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
      if (error) throw error;
      const d = data || {};
      F.forEach(k => { const el = $(`f-${p}-${k}`); if (el) el.value = d[k] == null ? "" : (typeof d[k] === "boolean" ? String(d[k]) : d[k]); });
      if (!data) note(`${p}-msg`, "مفيش صف إعدادات في القاعدة. شغّل ملف admin-panel.sql عشان يتعمل الصف الافتراضي.", "error");
    } catch (e) { note(`${p}-msg`, describe(e), "error"); }
  }
  $(`${p}-reload`).addEventListener("click", load);
  $(`${p}-form`).addEventListener("submit", async ev => {
    ev.preventDefault();
    const btn = $(`${p}-save`); btn.disabled = true;
    const payload = {
      id: 1,
      site_name: $(`f-${p}-site_name`).value.trim() || null,
      tagline: $(`f-${p}-tagline`).value.trim() || null,
      welcome_message: $(`f-${p}-welcome_message`).value.trim() || null,
      default_theme: $(`f-${p}-default_theme`).value,
      default_lang: $(`f-${p}-default_lang`).value,
      ads_enabled: $(`f-${p}-ads_enabled`).value === "true",
      contact_whatsapp: $(`f-${p}-contact_whatsapp`).value.trim() || null,
      maintenance_mode: $(`f-${p}-maintenance_mode`).value === "true",
      updated_at: new Date().toISOString()
    };
    try {
      const { error } = await sb.from("site_settings").upsert(payload, { onConflict: "id" });
      if (error) throw error;
      toast("اتحفظت الإعدادات");
      logAction("تعديل إعدادات الموقع", payload.site_name, { ads: payload.ads_enabled, maintenance: payload.maintenance_mode });
      note(`${p}-msg`, "تم الحفظ.", "success");
    } catch (e) { note(`${p}-formMsg`, describe(e), "error"); }
    finally { btn.disabled = false; }
  });
  load();
  return { load: load };
}

/* =================  الصلاحيات والأمان  ================= */
function mountSecurity(container) {
  const p = "sc";
  container.innerHTML = `
    <div class="stats-grid">
      <article class="stat-card"><span>حسابات الأدمن</span><strong id="${p}-cAdmins">—</strong><small>اللي يقدروا يدخلوا اللوحة</small></article>
      <article class="stat-card"><span>حسابك</span><strong id="${p}-cMe" style="font-size:15px">—</strong><small>الإيميل المسجّل بيه دلوقتي</small></article>
      <article class="stat-card"><span>آخر عملية مسجّلة</span><strong id="${p}-cLast" style="font-size:14px">—</strong><small>من سجل العمليات</small></article>
    </div>
    <section class="card">
      <div class="toolbar"><div><h2 style="margin:0">حسابات الإدارة</h2><div class="smallmuted">أي حساب هنا يقدروا يفتحوا اللوحة. الحساب نفسه بيتعمل من Authentication في Supabase.</div></div>
        <button class="btn secondary" id="${p}-reload" type="button">تحديث</button></div>
      <div id="${p}-msg"></div>
      <div class="vtable-box" style="max-height:none"><table class="vtable"><thead><tr><th>الإيميل</th><th>اتضاف</th><th>إجراء</th></tr></thead><tbody id="${p}-rows"></tbody></table></div>
      <form id="${p}-addForm" style="margin-top:16px"><div class="grid">
        <div class="full"><label for="f-${p}-email">إضافة أدمن بإيميله</label><input id="f-${p}-email" type="email" placeholder="name@example.com" required>
          <div class="smallmuted">لازم يكون له حساب مسجّل في Authentication الأول.</div></div>
      </div><div class="actions"><button class="btn" type="submit">إضافة</button></div>
      <div id="${p}-addMsg"></div></form>
    </section>
    <section class="card" style="margin-top:16px">
      <h2>تغيير كلمة المرور</h2>
      <p class="smallmuted">بتتغير لحسابك انت اللي مسجّل بيه دلوقتي.</p>
      <form id="${p}-passForm"><div class="grid">
        <div><label for="f-${p}-pass1">كلمة المرور الجديدة</label><input id="f-${p}-pass1" type="password" minlength="8" required autocomplete="new-password"></div>
        <div><label for="f-${p}-pass2">تأكيد كلمة المرور</label><input id="f-${p}-pass2" type="password" minlength="8" required autocomplete="new-password"></div>
      </div><div class="actions"><button class="btn" type="submit">تغيير كلمة المرور</button></div>
      <div id="${p}-passMsg"></div></form>
    </section>
    <section class="card" style="margin-top:16px">
      <div class="toolbar"><div><h2 style="margin:0">سجل العمليات</h2><div class="smallmuted">آخر ٣٠ عملية من اللوحة.</div></div></div>
      <div id="${p}-logMsg"></div>
      <div class="vtable-box"><table class="vtable"><thead><tr><th>الوقت</th><th>الإيميل</th><th>العملية</th><th>التفاصيل</th></tr></thead><tbody id="${p}-logRows"></tbody></table></div>
    </section>`;

  let admins = [];
  const me = () => (state.user && state.user.email) || "—";

  async function load() {
    note(`${p}-msg`, "");
    $(`${p}-cMe`).textContent = me();
    try {
      const { data, error } = await sb.rpc("admin_list_admins");
      if (error) throw error;
      admins = data || [];
      $(`${p}-cAdmins`).textContent = num(admins.length);
      $(`${p}-rows`).innerHTML = admins.map(a => `<tr>
        <td>${esc(a.email || "—")}</td>
        <td>${a.created_at ? new Date(a.created_at).toLocaleDateString("ar-EG") : "—"}</td>
        <td>${String(a.user_id) === String(state.user && state.user.id)
          ? `<span class="pill on">انت</span>`
          : `<button class="btn small danger" data-del="${a.user_id}" data-email="${esc(a.email || "")}" type="button">إزالة</button>`}</td>
      </tr>`).join("") || `<tr><td colspan="3">مفيش حسابات.</td></tr>`;
    } catch (e) {
      $(`${p}-rows`).innerHTML = `<tr><td colspan="3">مش قادر أقرا حسابات الأدمن.</td></tr>`;
      note(`${p}-msg`, describe(e), "error");
    }
    try {
      const { data, error } = await sb.from("admin_log").select("*").order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      const rows = data || [];
      $(`${p}-cLast`).textContent = rows[0] ? rows[0].action : "—";
      $(`${p}-logRows`).innerHTML = rows.map(r => `<tr>
        <td>${new Date(r.created_at).toLocaleString("ar-EG")}</td>
        <td>${esc(r.admin_email || "—")}</td>
        <td>${esc(r.action)}</td>
        <td>${esc(r.target || "")}</td>
      </tr>`).join("") || `<tr><td colspan="4">السجل فاضي.</td></tr>`;
    } catch (e) { note(`${p}-logMsg`, describe(e), "error"); }
  }

  $(`${p}-reload`).addEventListener("click", load);
  $(`${p}-rows`).addEventListener("click", async ev => {
    const btn = ev.target.closest("button[data-del]");
    if (!btn) return;
    if (!confirm(`هتشيل صلاحية الأدمن من ${btn.dataset.email}؟ الحساب نفسه مش هيتحذف من Authentication.`)) return;
    btn.disabled = true;
    try {
      const { error } = await sb.rpc("admin_remove", { p_user_id: btn.dataset.del });
      if (error) throw error;
      toast("اتشالت الصلاحية"); logAction("إزالة أدمن", btn.dataset.email, { user_id: btn.dataset.del });
      await load();
    } catch (e) { btn.disabled = false; note(`${p}-msg`, describe(e), "error"); }
  });
  $(`${p}-addForm`).addEventListener("submit", async ev => {
    ev.preventDefault();
    const email = $(`f-${p}-email`).value.trim();
    try {
      const { error } = await sb.rpc("admin_add_by_email", { p_email: email });
      if (error) throw error;
      toast("اتضاف أدمن"); logAction("إضافة أدمن", email, null);
      $(`f-${p}-email`).value = "";
      note(`${p}-addMsg`, "تمت الإضافة.", "success");
      await load();
    } catch (e) { note(`${p}-addMsg`, describe(e), "error"); }
  });
  $(`${p}-passForm`).addEventListener("submit", async ev => {
    ev.preventDefault();
    const p1 = $(`f-${p}-pass1`).value, p2 = $(`f-${p}-pass2`).value;
    if (p1 !== p2) { note(`${p}-passMsg`, "كلمتين المرور مش زي بعض.", "error"); return; }
    try {
      const { error } = await sb.auth.updateUser({ password: p1 });
      if (error) throw error;
      $(`f-${p}-pass1`).value = ""; $(`f-${p}-pass2`).value = "";
      note(`${p}-passMsg`, "اتغيرت كلمة المرور.", "success");
      toast("اتغيرت كلمة المرور");
      logAction("تغيير كلمة المرور", me(), null);
    } catch (e) { note(`${p}-passMsg`, describe(e), "error"); }
  });
  load();
  return { load: load };
}

/* =================  المستخدمون  ================= */
function mountUsers(container) {
  const p = "us";
  container.innerHTML = `
    <div class="stats-grid">
      <article class="stat-card"><span>حسابات الطلاب</span><strong id="${p}-cAll">—</strong><small>الظاهرة في السجل</small></article>
      <article class="stat-card"><span>نشطة</span><strong id="${p}-cActive">—</strong><small>بتقدر تدخل وتستخدم حسابها</small></article>
      <article class="stat-card"><span>محظورة</span><strong id="${p}-cBanned">—</strong><small>موقوفة ومش بتفتح حسابها</small></article>
      <article class="stat-card"><span>مش في السجل</span><strong id="${p}-cHidden">—</strong><small>اتشالت من القايمة بس — حساباتها شغالة عادي</small></article>
    </div>
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">إدارة الطلاب</h2><div class="smallmuted">ابحث بالاسم أو الإيميل، شوف بيانات كل حساب، واقفله لو محتاج. «حذف من السجل» بيشيل الحساب من القايمة دي بس — الحساب نفسه بيفضل شغال.</div></div>
        <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
      </div>
      <div class="grade-tabs" id="${p}-gtabs" style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 4px">
        <button class="gtab active" data-g="g3" type="button">الثالث الثانوي</button>
        <button class="gtab" data-g="g2" type="button">الثاني الثانوي</button>
        <button class="gtab" data-g="g1" type="button">الأول الثانوي</button>
      </div>
      <div class="list-toolbar" style="grid-template-columns:minmax(0,1.6fr) minmax(0,.9fr)">
        <input id="${p}-search" type="search" placeholder="ابحث بالاسم أو الإيميل أو الموبايل…" autocomplete="off">
        <select id="${p}-filter">
          <option value="all">كل الحسابات</option>
          <option value="active">النشطة بس</option>
          <option value="banned">المحظورة بس</option>
        </select>
      </div>
      <div id="${p}-msg"></div>
      <div id="${p}-list" class="st-list"><div class="smallmuted">جارٍ التحميل…</div></div>
      <div class="actions" style="margin-top:14px"><button class="btn secondary" id="${p}-goSecurity" type="button">إدارة حسابات الأدمن</button></div>
    </section>

    <section class="card" id="${p}-hiddenCard">
      <div class="toolbar">
        <div><h2 style="margin:0">حسابات مش في السجل</h2><div class="smallmuted">حسابات اتشالت من القايمة ومش بتتحسب في العدادات. الحساب نفسه شغال وبيدخل الموقع عادي — «رجّع للسجل» بيرجّعه للقايمة.</div></div>
        <button class="btn secondary" id="${p}-hrefresh" type="button">تحديث</button>
      </div>
      <div id="${p}-hidden"><div class="smallmuted">بتحميل…</div></div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">سجل الحسابات المحذوفة</h2><div class="smallmuted">كل حساب اتحذف، مين حذفه وإمتى — عشان متتلخبطش لو حساب اختفى.</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn secondary" id="${p}-drefresh" type="button">تحديث</button>
          <button class="btn danger" id="${p}-dclear" type="button">حذف السجل</button>
        </div>
      </div>
      <div id="${p}-deleted"><div class="smallmuted">بتحميل…</div></div>
    </section>

    <section class="card" id="${p}-examCard">
      <div class="toolbar">
        <div><h2 style="margin:0">نتائج الامتحانات</h2><div class="smallmuted">كل امتحان اتسلّم على الموقع: عدد المحاولات والطلاب ومتوسط النتيجة. اضغط «النتائج» جنب أي طالب لعرض درجاته.</div></div>
        <button class="btn secondary" id="${p}-examRefresh" type="button">تحديث</button>
      </div>
      <div id="${p}-examMsg"></div>
      <div class="vtable-box"><table class="vtable"><thead><tr><th>الامتحان</th><th>المادة</th><th>محاولات</th><th>طلاب</th><th>المتوسط</th></tr></thead><tbody id="${p}-examRows"></tbody></table></div>
    </section>

    <section class="card" id="${p}-resultsCard" style="margin-top:16px;display:none">
      <div class="toolbar">
        <div><h2 style="margin:0" id="${p}-resultsTitle">نتائج الطالب</h2><div class="smallmuted" id="${p}-resultsSub"></div></div>
        <button class="btn secondary" id="${p}-resultsClose" type="button">إغلاق</button>
      </div>
      <div id="${p}-resultsMsg"></div>
      <div class="vtable-box"><table class="vtable"><thead><tr><th>التاريخ</th><th>الامتحان</th><th>المادة</th><th>الدرجة</th><th>النسبة</th><th>الوقت</th></tr></thead><tbody id="${p}-resultsRows"></tbody></table></div>
    </section>`;

  let rows = [];
  let query = "";
  let typing = null;
  let gradeTab = "g3";   /* تالتة افتراضي */
  const adminIds = new Set();
  /* الحسابات اللي اتشالت من السجل: مش بتظهر في القايمة ولا في العدادات */
  let hiddenRows = [];
  let hiddenIds = new Set();
  let hiddenOk = true;

  function fmtDT(v) {
    if (!v) return "—";
    try {
      return new Date(v).toLocaleString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch (e) { return "—"; }
  }

  function canDelete(id) {
    return !!id && id !== (state.user && state.user.id) && !adminIds.has(id);
  }

  function fmtDate(v) {
    if (!v) return "—";
    try { return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" }); }
    catch (e) { return "—"; }
  }

  function render() {
    const filter = $(`${p}-filter`).value;
    const list = $(`${p}-list`);
    const q = query.trim().toLowerCase();

    /* الحسابات المش في السجل مبتدخلش القايمة ولا العدادات */
    const inRegister = rows.filter(r => !hiddenIds.has(String(r.id)));
    const gOf = r => (r.grade || "g3");
    const inGrade = inRegister.filter(r => gOf(r) === gradeTab);

    /* أعداد كل صف على التابات */
    const gtabs = $(`${p}-gtabs`);
    if (gtabs) {
      const cnt = { g1: 0, g2: 0, g3: 0 };
      inRegister.forEach(r => { const g = gOf(r); if (cnt[g] != null) cnt[g]++; });
      const label = { g3: "الثالث الثانوي", g2: "الثاني الثانوي", g1: "الأول الثانوي" };
      gtabs.querySelectorAll("[data-g]").forEach(b => {
        const g = b.dataset.g;
        b.textContent = label[g] + " (" + num(cnt[g]) + ")";
        b.classList.toggle("active", g === gradeTab);
      });
    }

    const shown = inGrade.filter(r => {
      if (filter !== "all" && (r.status || "active") !== filter) return false;
      if (!q) return true;
      return ((r.full_name || "") + " " + (r.email || "") + " " + (r.phone || "")).toLowerCase().includes(q);
    });

    $(`${p}-cAll`).textContent = num(inGrade.length);
    $(`${p}-cActive`).textContent = num(inGrade.filter(r => (r.status || "active") === "active").length);
    $(`${p}-cBanned`).textContent = num(inGrade.filter(r => r.status === "banned").length);
    const cHidden = $(`${p}-cHidden`);
    if (cHidden) cHidden.textContent = hiddenOk ? num(hiddenRows.length) : "—";

    if (!inRegister.length) {
      list.innerHTML = `<div class="notice">${rows.length ? "كل الحسابات اللي في القايمة اتشالت من السجل — موجودة تحت في «حسابات مش في السجل»." : "مفيش حسابات طلاب لحد الآن. أول ما طالب يعمل حساب على الموقع هيظهر هنا."}</div>`;
      return;
    }
    if (!shown.length) {
      list.innerHTML = '<div class="notice">مفيش نتايج مطابقة للبحث.</div>';
      return;
    }

    list.innerHTML = shown.map(r => {
      const banned = r.status === "banned";
      const chips = [
        r.phone ? `<span class="st-chip st-chip-phone" dir="ltr">${esc(r.phone)}</span>` : '<span class="st-chip warn">مفيش رقم موبايل</span>',
        r.governorate ? `<span class="st-chip">${esc(r.governorate)}</span>` : "",
        r.school ? `<span class="st-chip">${esc(r.school)}</span>` : "",
        r.track ? `<span class="st-chip">${esc(TRACK_LABEL[r.track] || r.track)}</span>` : '<span class="st-chip warn">مفيش شعبة</span>',
        `<span class="st-chip">${esc(GRADE_LABEL[gOf(r)] || "الثالث الثانوي")}</span>`,
      ].filter(Boolean).join("");
      return `<article class="st-card">
        <div class="st-top">
          <div>
            <div class="st-name">${esc(r.full_name || "من غير اسم")}</div>
            <div class="st-mail" dir="ltr">${esc(r.email || "—")}</div>
          </div>
          <span class="st-badge ${banned ? "bad" : "ok"}">${banned ? "محظور" : "نشط"}</span>
        </div>
        <div class="st-meta">${chips || '<span class="st-chip">مفيش بيانات إضافية</span>'}</div>
        <div class="st-foot">
          <div class="smallmuted">اتسجل: ${fmtDate(r.created_at)}${r.last_sign_in_at ? " · آخر دخول: " + fmtDate(r.last_sign_in_at) : " · لسه ما دخلش"}</div>
          <div class="smallmuted">${r.exams_taken ? `امتحانات: ${num(r.exams_taken)} · آخر درجة: ${num(r.last_exam_score)}/${num(r.last_exam_total)}` : "مفيش امتحانات محلولة"}</div>
          <input data-nameinput="${esc(r.id)}" type="text" value="${esc(r.full_name || "")}" placeholder="اسم الطالب" aria-label="اسم الطالب" style="max-width:170px">
          <button class="st-btn" data-savename="${esc(r.id)}" type="button">حفظ الاسم</button>
          <select data-track="${esc(r.id)}" style="max-width:150px">
            ${TRACK_OPTIONS.map(([v, l]) => `<option value="${v}" ${r.track === v ? "selected" : ""}>${l}</option>`).join("")}
          </select>
          <button class="st-btn" data-savetrack="${esc(r.id)}" type="button">حفظ الشعبة</button>
          <select data-grade="${esc(r.id)}" style="max-width:140px">
            <option value="g3" ${gOf(r) === "g3" ? "selected" : ""}>الثالث الثانوي</option>
            <option value="g2" ${gOf(r) === "g2" ? "selected" : ""}>الثاني الثانوي</option>
            <option value="g1" ${gOf(r) === "g1" ? "selected" : ""}>الأول الثانوي</option>
          </select>
          <button class="st-btn" data-savegrade="${esc(r.id)}" type="button">حفظ الصف</button>
          <button class="st-btn" data-results="${esc(r.id)}" data-name="${esc(r.full_name || r.email || "")}" type="button">النتائج</button>
          <button class="st-btn" data-pass="${esc(r.id)}" type="button">كلمة السر</button>
          <button class="st-btn ${banned ? "ok" : "danger"}" data-id="${esc(r.id)}" data-act="${banned ? "unban" : "ban"}" type="button">${banned ? "فك الحظر" : "حظر الحساب"}</button>
          ${canDelete(r.id) ? `<button class="st-btn" data-hide="${esc(r.id)}" data-name="${esc(r.full_name || r.email || "")}" type="button">حذف من السجل</button>` : ""}
          ${canDelete(r.id) ? `<button class="st-btn danger" data-del="${esc(r.id)}" type="button">حذف الحساب</button>` : ""}
        </div>
      </article>`;
    }).join("");

    const gt = $(`${p}-gtabs`);
    if (gt) gt.querySelectorAll("[data-g]").forEach(b => {
      b.addEventListener("click", () => { gradeTab = b.dataset.g; render(); });
    });

    list.querySelectorAll("[data-savegrade]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.savegrade;
        const sel = list.querySelector(`[data-grade="${id}"]`);
        const val = sel ? sel.value : "";
        if (!val) return;
        btn.disabled = true;
        try {
          const { data, error } = await sb.rpc("admin_set_student_grade", { p_user_id: id, p_grade: val });
          if (error) throw error;
          if (data && data.ok === false) throw new Error(data.error || "failed");
          toast("اتغير الصف");
          logAction("تغيير صف", "", GRADE_LABEL[val] || val);
          await load();
        } catch (e) { btn.disabled = false; toast(describe(e), "error"); }
      });
    });

    list.querySelectorAll("[data-act]").forEach(btn => {
      btn.addEventListener("click", () => {
        changeStatus(btn.dataset.id, btn.dataset.act === "ban" ? "banned" : "active", btn);
      });
    });

    list.querySelectorAll("[data-savetrack]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.savetrack;
        const sel = list.querySelector(`[data-track="${id}"]`);
        const val = sel ? sel.value : "";
        if (!val) return;
        btn.disabled = true;
        try {
          const { data, error } = await sb.rpc("admin_set_student_track", { p_user_id: id, p_track: val });
          if (error) throw error;
          if (data && data.ok === false) throw new Error(data.error || "failed");
          toast("اتغيرت الشعبة");
          logAction("تغيير شعبة", "", TRACK_LABEL[val] || val);
          await load();
        } catch (e) { btn.disabled = false; toast(describe(e), "error"); }
      });
    });

    list.querySelectorAll("[data-results]").forEach(btn => {
      btn.addEventListener("click", () => openResults(btn.dataset.results, btn.dataset.name));
    });

    list.querySelectorAll("[data-savename]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.savename;
        const inp = list.querySelector(`[data-nameinput="${id}"]`);
        const val = inp ? inp.value.trim() : "";
        if (val.length < 2) { toast("اكتب اسم صحيح (حرفين على الأقل)", "error"); return; }
        btn.disabled = true;
        const oldLabel = btn.textContent;
        btn.textContent = "…";
        try {
          const { data, error } = await sb.rpc("admin_set_student_name", { p_user_id: id, p_full_name: val });
          if (error) throw error;
          if (data && data.ok === false) throw new Error(data.error || "failed");
          toast("اتحفظ الاسم");
          logAction("تعديل اسم الطالب", val, null);
          await load();
        } catch (e) {
          const m = String((e && (e.message || e.error_description)) || e);
          if (/could not find the function|schema cache/i.test(m)) toast("دالة تعديل الاسم لسه مش موجودة على القاعدة.", "error");
          else if (/bad_name/.test(m)) toast("الاسم قصير أوي.", "error");
          else if (/name_too_long/.test(m)) toast("الاسم طويل أوي (٦٠ حرف كحد أقصى).", "error");
          else if (/admin_account/.test(m)) toast("مش مسموح تعدّل اسم حساب أدمن من هنا.", "error");
          else toast(describe(e), "error");
        } finally {
          btn.disabled = false;
          btn.textContent = oldLabel;
        }
      });
    });

    list.querySelectorAll("[data-pass]").forEach(btn => {
      btn.addEventListener("click", () => openPasswordModal(btn.dataset.pass));
    });

    list.querySelectorAll("[data-del]").forEach(btn => {
      btn.addEventListener("click", () => openDeleteModal(btn.dataset.del));
    });

    list.querySelectorAll("[data-hide]").forEach(btn => {
      btn.addEventListener("click", () => hideFromRegister(btn.dataset.hide, btn.dataset.name, btn));
    });
  }

  /* ---------- حسابات مش في السجل ---------- */
  async function hideFromRegister(id, name, btn) {
    if (!id) return;
    const who = name || "الحساب";
    if (!confirm(`تشيل «${who}» من سجل حسابات الطلاب؟\n\nالحساب نفسه بيفضل موجود وشغال — بيدخل الموقع ويستخدمه عادي، ومش هيتوقف ومش هيتمسح.\nهيختفي من القايمة والعدادات، وتقدر ترجّعه في أي وقت من «حسابات مش في السجل».`)) return;
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = "…";
    try {
      const { data, error } = await sb.rpc("admin_hide_student", { p_user_id: id, p_hidden: true });
      if (error) throw error;
      if (data && data.ok === false) throw new Error(data.error || "failed");
      logAction("حذف من السجل", who, null);
      toast("اتشال من السجل — الحساب شغال زي ما هو");
      await load();
    } catch (e) {
      const m = String((e && (e.message || e.error_description)) || e);
      if (/could not find the function|schema cache/i.test(m)) toast("الميزة دي محتاجة أمر SQL واحد يتشغّل في سوبابيز مرة واحدة.", "error");
      else if (/cannot_hide_admin/.test(m)) toast("مش مسموح تشيل حساب أدمن من السجل.", "error");
      else if (/student_not_found/.test(m)) toast("الحساب مش موجود.", "error");
      else toast(describe(e), "error");
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  async function restoreToRegister(id, name, btn) {
    if (!id) return;
    const who = name || "الحساب";
    if (!confirm(`ترجّع «${who}» لسجل حسابات الطلاب؟\nهيرجع يظهر في القايمة والعدادات زي الأول.`)) return;
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = "…";
    try {
      const { data, error } = await sb.rpc("admin_hide_student", { p_user_id: id, p_hidden: false });
      if (error) throw error;
      if (data && data.ok === false) throw new Error(data.error || "failed");
      logAction("رجّع للسجل", who, null);
      toast("رجع للسجل");
      await load();
    } catch (e) {
      const m = String((e && (e.message || e.error_description)) || e);
      if (/could not find the function|schema cache/i.test(m)) toast("الميزة دي محتاجة أمر SQL واحد يتشغّل في سوبابيز مرة واحدة.", "error");
      else if (/student_not_found/.test(m)) toast("الحساب مش موجود.", "error");
      else toast(describe(e), "error");
      btn.disabled = false;
      btn.textContent = old;
    }
  }

  async function loadHidden() {
    const host = $(`${p}-hidden`);
    if (!host) return;
    try {
      const { data, error } = await sb.rpc("admin_list_hidden_students");
      if (error) throw error;
      hiddenRows = Array.isArray(data) ? data : [];
      hiddenIds = new Set(hiddenRows.map(r => String(r.id)));
      hiddenOk = true;
      renderHidden();
    } catch (e) {
      hiddenRows = [];
      hiddenIds = new Set();
      hiddenOk = false;
      const m = String((e && (e.message || e.error_description)) || e);
      host.innerHTML = /could not find the function|schema cache|admin_list_hidden_students/i.test(m)
        ? '<div class="notice">القسم ده محتاج أمر SQL واحد يتشغّل في Supabase مرة واحدة (بيضيف عمود الحالة ودوال «حذف من السجل»). بعد ما يتشغّل، اضغط «تحديث» وهو يشتغل.</div>'
        : `<div class="notice error">${esc(describe(e))}</div>`;
    }
  }

  function renderHidden() {
    const host = $(`${p}-hidden`);
    if (!host) return;
    if (!hiddenRows.length) {
      host.innerHTML = '<div class="notice">مفيش حسابات مش في السجل دلوقتي.</div>';
      return;
    }
    host.innerHTML = hiddenRows.map(r => `<article class="st-card">
        <div class="st-top">
          <div>
            <div class="st-name">${esc(r.full_name || "من غير اسم")}</div>
            <div class="st-mail" dir="ltr">${esc(r.email || "—")}</div>
          </div>
          <span class="st-badge">مش في السجل</span>
        </div>
        <div class="st-meta">
          ${r.hidden_at ? `<span class="st-chip">اتشال: ${fmtDT(r.hidden_at)}</span>` : ""}
          ${r.hidden_by ? `<span class="st-chip" dir="ltr">شاله: ${esc(r.hidden_by)}</span>` : ""}
          <span class="st-chip">${r.status === "banned" ? "محظور" : "الحساب شغال"}</span>
        </div>
        <div class="st-foot">
          <div class="smallmuted">اتسجل: ${fmtDate(r.created_at)}${r.last_sign_in_at ? " · آخر دخول: " + fmtDate(r.last_sign_in_at) : " · لسه ما دخلش"}</div>
          <button class="st-btn ok" data-restore="${esc(r.id)}" data-name="${esc(r.full_name || r.email || "")}" type="button">رجّع للسجل</button>
        </div>
      </article>`).join("");
    host.querySelectorAll("[data-restore]").forEach(btn => {
      btn.addEventListener("click", () => restoreToRegister(btn.dataset.restore, btn.dataset.name, btn));
    });
  }

  function fmtMin(sec) {
    if (!sec) return "—";
    const m = Math.round(Number(sec) / 60);
    return m + " د";
  }

  async function loadExamOverview() {
    const tbody = $(`${p}-examRows`);
    if (!tbody) return;
    note(`${p}-examMsg`, "");
    try {
      const { data, error } = await sb.rpc("admin_exam_overview");
      if (error) throw error;
      const rows = data || [];
      if (!rows.length) { tbody.innerHTML = '<tr><td colspan="5">مفيش امتحانات متسجلة لحد الآن.</td></tr>'; return; }
      tbody.innerHTML = rows.map(r => `<tr>
        <td>${esc(r.exam_title || r.exam_code || "—")}</td>
        <td>${esc(r.subject || "—")}</td>
        <td>${num(r.n)}</td>
        <td>${num(r.students)}</td>
        <td>${r.avg_pct == null ? "—" : num(r.avg_pct) + "%"}</td>
      </tr>`).join("");
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="5">مش قادر أقرا نتائج الامتحانات.</td></tr>';
      note(`${p}-examMsg`, describe(e), "error");
    }
  }

  async function openResults(userId, name) {
    const card = $(`${p}-resultsCard`);
    const tbody = $(`${p}-resultsRows`);
    card.style.display = "";
    $(`${p}-resultsTitle`).textContent = "نتائج " + (name || "الطالب");
    $(`${p}-resultsSub`).textContent = "آخر ١٠٠ محاولة";
    tbody.innerHTML = '<tr><td colspan="6">بتحميل…</td></tr>';
    note(`${p}-resultsMsg`, "");
    card.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const { data, error } = await sb.rpc("admin_student_exams", { p_user_id: userId });
      if (error) throw error;
      const rows = data || [];
      if (!rows.length) { tbody.innerHTML = '<tr><td colspan="6">الطالب ده لسه ما سلّمش أي امتحان.</td></tr>'; return; }
      const done = rows.length;
      const avg = Math.round(rows.reduce((a, r) => a + (r.pct || 0), 0) / done);
      $(`${p}-resultsSub`).textContent = "امتحانات: " + num(done) + " · المتوسط: " + num(avg) + "%";
      tbody.innerHTML = rows.map(r => `<tr>
        <td>${fmtDT(r.created_at)}</td>
        <td>${esc(r.exam_title || r.exam_code || "—")}</td>
        <td>${esc(r.subject || "—")}</td>
        <td>${num(r.score)}/${num(r.total)}</td>
        <td>${r.pct == null ? "—" : num(r.pct) + "%"}</td>
        <td>${fmtMin(r.used_seconds)}</td>
      </tr>`).join("");
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="6">مش قادر أقرا النتائج.</td></tr>';
      note(`${p}-resultsMsg`, describe(e), "error");
    }
  }

  // ---------- تغيير كلمة سر طالب من لوحة الأدمن ----------
  function genPassword() {
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    const buf = (window.crypto && window.crypto.getRandomValues) ? window.crypto.getRandomValues(new Uint8Array(10)) : null;
    for (let i = 0; i < 10; i++) {
      const n = buf ? buf[i] % chars.length : Math.floor(Math.random() * chars.length);
      out += chars.charAt(n);
    }
    return out;
  }

  function openPasswordModal(id) {
    const student = rows.find(r => r.id === id) || {};
    const who = student.email || student.full_name || "الطالب";
    const back = document.createElement("div");
    back.className = "modal";
    back.innerHTML = `
      <div class="modal-card" style="max-width:480px">
        <div class="modal-head">
          <h2>كلمة سر جديدة</h2>
          <button class="icon-btn" type="button" data-x aria-label="إغلاق">✕</button>
        </div>
        <div class="modal-body">
          <div id="pwStep1">
            <p class="smallmuted" style="margin:0 0 12px">هتتغير كلمة سر <b dir="ltr">${esc(who)}</b> فورًا، وكل جلساته القديمة هتقفل.</p>
            <label class="smallmuted" for="pwNew" style="display:block;margin-bottom:6px">كلمة السر الجديدة (٨ حروف أو أرقام على الأقل)</label>
            <input id="pwNew" type="text" dir="ltr" autocomplete="new-password" placeholder="8+ حروف أو أرقام" style="margin-bottom:8px">
            <button class="btn secondary small" type="button" data-gen>اقترح كلمة سر</button>
            <div id="pwMsg" class="smallmuted" style="margin-top:10px"></div>
            <div style="display:flex;gap:8px;margin-top:14px">
              <button class="btn" type="button" data-save>حفظ كلمة السر</button>
              <button class="btn secondary" type="button" data-x>إلغاء</button>
            </div>
          </div>
          <div id="pwStep2" style="display:none">
            <p style="margin:0 0 10px;color:var(--ok);font-weight:bold">اتغيرت كلمة السر</p>
            <p class="smallmuted" style="margin:0 0 8px">دي كلمة السر الجديدة — هتظهر هنا مرة واحدة بس، انسخها وابعتها للطالب:</p>
            <div style="display:flex;gap:8px;align-items:center">
              <input id="pwShown" type="text" dir="ltr" readonly>
              <button class="btn secondary small" type="button" data-copy>نسخ</button>
            </div>
            <div style="margin-top:14px"><button class="btn secondary" type="button" data-x>تم</button></div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(back);

    const close = () => back.remove();
    back.querySelectorAll("[data-x]").forEach(b => b.addEventListener("click", close));
    back.addEventListener("click", e => { if (e.target === back) close(); });

    const input = back.querySelector("#pwNew");
    const msg = back.querySelector("#pwMsg");
    const saveBtn = back.querySelector("[data-save]");

    back.querySelector("[data-gen]").addEventListener("click", () => {
      input.value = genPassword();
      msg.textContent = "";
    });

    saveBtn.addEventListener("click", async () => {
      const pw = input.value.trim();
      if (pw.length < 8) {
        msg.style.color = "var(--bad)";
        msg.textContent = "كلمة السر لازم ٨ حروف أو أرقام على الأقل.";
        return;
      }
      saveBtn.disabled = true;
      msg.style.color = "var(--muted)";
      msg.textContent = "بنحفظ…";
      try {
        const { error } = await sb.rpc("admin_set_student_password", { student_id: id, new_password: pw });
        if (error) throw error;
        back.querySelector("#pwStep1").style.display = "none";
        back.querySelector("#pwStep2").style.display = "block";
        back.querySelector("#pwShown").value = pw;
        back.querySelector("[data-copy]").addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(pw); toast("اتنسخت"); }
          catch (e) { back.querySelector("#pwShown").select(); }
        });
        logAction("تغيير كلمة سر", who, null);
      } catch (e) {
        const m = String((e && (e.message || e.error_description)) || e);
        msg.style.color = "var(--bad)";
        if (/could not find the function|schema cache/i.test(m)) msg.textContent = "الدالة admin_set_student_password لسه مش موجودة على القاعدة.";
        else if (/weak_password/.test(m)) msg.textContent = "كلمة السر قصيرة (٨ على الأقل).";
        else if (/not_allowed_on_admin/.test(m)) msg.textContent = "مش مسموح تغيّر كلمة سر حساب أدمن من هنا.";
        else if (/student_not_found/.test(m)) msg.textContent = "الحساب مش موجود.";
        else msg.textContent = m;
        saveBtn.disabled = false;
      }
    });

    setTimeout(() => input.focus(), 50);
  }

  function openDeleteModal(id) {
    const student = rows.find(r => r.id === id) || {};
    const who = student.email || student.full_name || "الطالب";
    const back = document.createElement("div");
    back.className = "modal";
    back.innerHTML = `
      <div class="modal-card" style="max-width:500px">
        <div class="modal-head">
          <h2>حذف حساب نهائي</h2>
          <button class="icon-btn" type="button" data-x aria-label="إغلاق">✕</button>
        </div>
        <div class="modal-body">
          <p style="margin:0 0 10px">هتحذف حساب <b>${esc(student.full_name || "من غير اسم")}</b> <b dir="ltr">${esc(who)}</b> نهائي.</p>
          <ul class="smallmuted" style="margin:0 0 12px;padding-inline-start:18px;line-height:2">
            <li>البروفايل وبياناته</li>
            <li>الفتح والاشتراكات اللي عليه</li>
            <li>طلبات الدفع وصور التحويل</li>
            <li>نتايج الامتحانات</li>
            <li>حساب الدخول نفسه — مش هيقدر يدخل تاني</li>
          </ul>
          <div class="notice error" style="margin-bottom:12px">الحذف مالوش رجوع.</div>
          <div id="delMsg" class="smallmuted" style="margin-bottom:10px"></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn" type="button" data-do style="background:#7a2c34">احذف نهائي</button>
            <button class="btn secondary" type="button" data-x>إلغاء</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(back);

    const close = () => back.remove();
    back.querySelectorAll("[data-x]").forEach(b => b.addEventListener("click", close));
    back.addEventListener("click", e => { if (e.target === back) close(); });

    const msg = back.querySelector("#delMsg");
    const go = back.querySelector("[data-do]");
    go.addEventListener("click", async () => {
      go.disabled = true;
      go.textContent = "بنحذف…";
      msg.style.color = "var(--muted)";
      msg.textContent = "";
      try {
        const { data, error } = await sb.rpc("admin_delete_student", { p_user_id: id });
        if (error) throw error;
        if (data && data.ok === false) throw new Error(data.error || "failed");
        const proofs = (data && Array.isArray(data.proofs)) ? data.proofs : [];
        if (proofs.length) {
          try { await sb.storage.from("payment-proofs").remove(proofs); } catch (e) { /* الصور هتتشال بعدين */ }
        }
        logAction("حذف حساب", who, "فتح: " + ((data && data.grants_removed) || 0) + " · طلبات: " + ((data && data.requests_removed) || 0));
        toast("اتحذف الحساب");
        close();
        await load();
        await loadDeleted();
      } catch (e) {
        const m = String((e && (e.message || e.error_description)) || e);
        msg.style.color = "var(--bad)";
        if (/could not find the function|schema cache/i.test(m)) msg.textContent = "دالة الحذف لسه مش موجودة على القاعدة — شغّل أمر SQL بتاع حذف الحساب.";
        else if (/cannot_delete_self/.test(m)) msg.textContent = "مش مسموح تحذف حسابك أنت.";
        else if (/cannot_delete_admin/.test(m)) msg.textContent = "مش مسموح تحذف حساب أدمن من هنا.";
        else if (/student_not_found/.test(m)) msg.textContent = "الحساب مش موجود بالفعل.";
        else msg.textContent = m;
        go.disabled = false;
        go.textContent = "احذف نهائي";
      }
    });
  }

  async function loadDeleted() {
    const host = $(`${p}-deleted`);
    if (!host) return;
    try {
      const { data, error } = await sb.rpc("admin_list_deleted_students", { p_limit: 50 });
      if (error) throw error;
      const list = Array.isArray(data) ? data : [];
      if (!list.length) { host.innerHTML = '<div class="notice">مفيش حسابات اتحذفت لحد الآن.</div>'; return; }
      host.innerHTML = list.map(d => `<article class="st-card">
        <div class="st-top">
          <div>
            <div class="st-name">${esc(d.full_name || "من غير اسم")}</div>
            <div class="st-mail" dir="ltr">${esc(d.email || "—")}</div>
          </div>
          <span class="st-badge bad">محذوف</span>
        </div>
        <div class="st-meta">
          <span class="st-chip">اتحذف: ${fmtDT(d.deleted_at)}</span>
          ${d.deleted_by_email ? `<span class="st-chip" dir="ltr">حذفه: ${esc(d.deleted_by_email)}</span>` : ""}
          <span class="st-chip">فتح: ${num(d.grants_removed)}</span>
          <span class="st-chip">طلبات: ${num(d.requests_removed)}</span>
          <span class="st-chip">امتحانات: ${num(d.attempts_removed)}</span>
        </div>
      </article>`).join("");
    } catch (e) {
      const m = String((e && e.message) || "");
      if (/could not find the function|schema cache|admin_list_deleted_students/i.test(m)) {
        host.innerHTML = '<div class="notice">القسم ده محتاج أمر SQL بتاع حذف الحساب. شغّله في Supabase > SQL Editor وبعدها اضغط «تحديث».</div>';
      } else {
        host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`;
      }
    }
  }

  async function changeStatus(id, status, btn) {
    const student = rows.find(r => r.id === id);
    const who = (student && (student.email || student.full_name)) || "الحساب";
    const question = status === "banned"
      ? `تحظر حساب ${who}؟ مش هيقدر يدخل بحسابه ولا يعدّل بياناته.`
      : `تفك حظر حساب ${who}؟ هيرجع يستخدم حسابه عادي.`;
    if (!confirm(question)) return;

    btn.disabled = true;
    btn.textContent = "…";
    try {
      const { error } = await sb.rpc("admin_set_student_status", { student_id: id, new_status: status });
      if (error) throw error;
      logAction(status === "banned" ? "ban_student" : "unban_student", who);
      toast(status === "banned" ? "تم حظر الحساب." : "تم فك الحظر.");
      await load();
    } catch (e) {
      note(`${p}-msg`, describe(e), "error");
      btn.disabled = false;
      btn.textContent = status === "banned" ? "حظر الحساب" : "فك الحظر";
    }
  }

  $(`${p}-examRefresh`).addEventListener("click", loadExamOverview);
  $(`${p}-resultsClose`).addEventListener("click", () => { $(`${p}-resultsCard`).style.display = "none"; });
  loadExamOverview();

  async function load() {
    clearNote(`${p}-msg`);
    await loadHidden();
    try {
      const { data, error } = await sb.rpc("admin_list_students", { search_term: query.trim() || null });
      if (error) throw error;
      rows = Array.isArray(data) ? data : [];
      try {
        const a = await sb.from("admin_users").select("user_id");
        adminIds.clear();
        ((a && a.data) || []).forEach(x => adminIds.add(x.user_id));
      } catch (e) { /* لو مش مقروء، الزرار بيتخفي بس للسيرفر */ }
      render();
    } catch (e) {
      const msg = (e && (e.message || e.details || e)) + "";
      if (/admin_list_students|could not find the function|schema cache/i.test(msg)) {
        note(`${p}-msg`, "القسم ده محتاج أمر SQL بتاع الحسابات (جدول profiles ودوال الإدارة). شغّله في Supabase > SQL Editor وبعدها اضغط «تحديث».", "error");
      } else {
        note(`${p}-msg`, describe(e), "error");
      }
      $(`${p}-list`).innerHTML = "";
    }
  }

  $(`${p}-search`).addEventListener("input", e => {
    query = e.target.value;
    clearTimeout(typing);
    typing = setTimeout(load, 320);
  });
  $(`${p}-filter`).addEventListener("change", render);
  $(`${p}-refresh`).addEventListener("click", () => { load(); loadDeleted(); });
  $(`${p}-hrefresh`).addEventListener("click", loadHidden);
  $(`${p}-drefresh`).addEventListener("click", loadDeleted);
  $(`${p}-dclear`).addEventListener("click", async function () {
    const btn = this;
    // بنجيب العدد الحقيقي من السيرفر قبل ما نسأل
    const { data: rows, error: e0 } = await sb.rpc("admin_list_deleted_students", { p_limit: 200 });
    if (e0) { toast(describe(e0), "error"); return; }
    const n = Array.isArray(rows) ? rows.length : 0;
    if (!n) { toast("السجل فاضي أصلًا.", "error"); return; }
    if (!confirm("هتمسح سجل " + num(n) + " حساب محذوف" + (n >= 200 ? " (أو أكتر)" : "") + " — السجل بس، والحسابات نفسها مش هتتأثر. متأكد؟")) return;
    btn.disabled = true;
    try {
      const { data, error } = await sb.rpc("admin_clear_deleted_students");
      if (error) throw error;
      toast("اتمسح سجل " + num(Number(data) || n) + " حساب");
      await loadDeleted();
    } catch (e) {
      const m = String((e && e.message) || "");
      toast(/could not find the function|schema cache/i.test(m) ? "محتاج تفعيل دالة الحذف في سوبابيز الأول." : describe(e), "error");
    } finally { btn.disabled = false; }
  });
  $(`${p}-goSecurity`).addEventListener("click", () => {
    const btn = document.querySelector('.nav-item[data-section="security"]');
    if (btn) btn.click();
  });

  load();
  loadDeleted();
  return { load: load };
}

/* =================  تحسين الرئيسية  ================= */
async function enhanceOverview() {
  const sec = $("section-overview");
  if (!sec || sec.dataset.enhanced) return;
  sec.dataset.enhanced = "1";

  const card = document.createElement("section");
  card.className = "card";
  card.style.marginTop = "14px";
  card.innerHTML = `
    <div class="toolbar"><div><h2 style="margin:0">ملخص المحتوى والمستخدمين</h2><div class="smallmuted">أرقام من أقسام المواد والدروس والمدرسين والاختبارات.</div></div>
      <button class="btn secondary" id="ov-refresh" type="button">تحديث</button></div>
    <div id="ov-msg"></div>
    <div class="stats-grid" style="margin:0">
      <article class="stat-card"><span>المواد</span><strong id="ov-subjects">—</strong><small>مسجّلة في قسم المواد</small></article>
      <article class="stat-card"><span>الدروس</span><strong id="ov-lessons">—</strong><small>مسجلة في قسم المواد</small></article>
      <article class="stat-card"><span>المدرسون</span><strong id="ov-teachers">—</strong><small>في دليل المدرسين</small></article>
      <article class="stat-card"><span>الأسئلة</span><strong id="ov-questions">—</strong><small>في بنوك الأسئلة</small></article>
    </div>`;
  const notice = sec.querySelector(".notice");
  if (notice) sec.insertBefore(card, notice); else sec.appendChild(card);

  const quick = sec.querySelector('.quick-link[data-go="reports"] small');
  if (quick) quick.textContent = "الزوار والصفحات والإعلانات";
  const quickContent = sec.querySelector('.quick-link[data-go="content"] small');
  if (quickContent) quickContent.textContent = "المواد والفصول والدروس";
  const quickSettings = sec.querySelector('.quick-link[data-go="settings"] small');
  if (quickSettings) quickSettings.textContent = "الإعدادات وإحصائيات الزوار";
  if (notice) notice.textContent = "الأرقام دي بتحسب اللي اتسجّل في اللوحة، مش عدد الدروس أو الأسئلة في الصفحات الثابتة.";

  async function load() {
    note("ov-msg", "");
    try {
      const [c, t, q] = await Promise.all([
        sb.from("content_items").select("kind"),
        sb.from("teachers").select("id"),
        sb.from("questions").select("id")
      ]);
      const kinds = (c.data || []).reduce((a, r) => { a[r.kind] = (a[r.kind] || 0) + 1; return a; }, {});
      $("ov-subjects").textContent = num(kinds.subject || 0);
      $("ov-lessons").textContent = num(kinds.lesson || 0);
      $("ov-teachers").textContent = t.error ? "—" : num((t.data || []).length);
      $("ov-questions").textContent = q.error ? "—" : num((q.data || []).length);
      if (c.error) note("ov-msg", describe(c.error), "error");
    } catch (e) { note("ov-msg", describe(e), "error"); }
  }
  $("ov-refresh").addEventListener("click", load);
  load();
}

/* =================  مين دفع + الدخل الشهري  ================= */
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

function cairoMonthKey(value) {
  if (!value) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit" }).formatToParts(new Date(value));
    const y = (parts.find(p => p.type === "year") || {}).value || "";
    const m = (parts.find(p => p.type === "month") || {}).value || "";
    return y && m ? y + "-" + m : "";
  } catch (e) { return ""; }
}

function monthLabel(key) {
  if (!key) return "من غير تاريخ";
  const bits = String(key).split("-");
  return (AR_MONTHS[Number(bits[1]) - 1] || bits[1]) + " " + bits[0];
}

function fmtDay(v) {
  if (!v) return "—";
  try { return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit" }); }
  catch (e) { return "—"; }
}

function moneyEgp(v) {
  if (v == null || v === "") return "—";
  return num(Math.round(Number(v))) + " جنيه";
}

function codeStateLabel(c) {
  if (!c) return "مفيش كود";
  if (c.revoked) return "ملغي";
  if (c.used_by_email) return "مستخدم";
  if (c.expires_at && new Date(c.expires_at) < new Date()) return "منتهي";
  return "متاح";
}

function mountPaid(container) {
  const p = "pd";

  container.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">مين دفع</h2>
          <div class="smallmuted">كل حساب فاتح بنك دلوقتي أو كان فاتح — من طلب دفع، أو فتح يدوي، أو كود اشتراك.</div></div>
        <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
      </div>
      <div class="stats-grid" style="margin-bottom:14px">
        <article class="stat-card"><span>مشتركين نشطين</span><strong id="${p}-cActive">—</strong><small>الفتح لسه شغال</small></article>
        <article class="stat-card"><span>إجمالي المدفوع</span><strong id="${p}-cPaid">—</strong><small>من طلبات الدفع المؤكدة</small></article>
        <article class="stat-card"><span>دفع من غير فتح</span><strong id="${p}-cOrphan">—</strong><small>اتأكد ومحصلش فتح</small></article>
        <article class="stat-card"><span>أكواد متفعلة</span><strong id="${p}-cCodes">—</strong><small>اتستخدمت على حسابات</small></article>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:12px">
        <label class="smallmuted">الشهر<select id="${p}-month"></select></label>
        <label class="smallmuted">المادة<select id="${p}-scope"></select></label>
        <label class="smallmuted">بحث بالاسم أو الإيميل أو الكود<input id="${p}-search" type="search" placeholder="اكتب اسم أو إيميل أو كود"></label>
      </div>
      <div id="${p}-msg"></div>
      <div id="${p}-list"><div class="smallmuted">بتحميل…</div></div>
    </section>`;

  let allRows = [];
  let totals = { paid: 0, payments: 0 };

  function buildRows(grants, payments, codes) {
    const byEmail = {};
    payments.forEach(r => {
      const key = String(r.email || "").toLowerCase();
      if (!key) return;
      (byEmail[key] = byEmail[key] || []).push(r);
    });
    const opened = {};
    const out = grants.map(g => {
      const email = String(g.user_email || "").toLowerCase();
      opened[email + "|" + String(g.scope || "")] = true;
      const list = (byEmail[email] || []).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      const match = list.find(r => r.scope === g.scope) || list[0] || null;
      const code = codes
        .filter(c => String(c.used_by_email || "").toLowerCase() === email)
        .filter(c => g.scope === "*" || c.scope === g.scope || c.scope === "*")
        .sort((a, b) => new Date(b.used_at || 0) - new Date(a.used_at || 0))[0] || null;
      const ends = g.ends_at ? new Date(g.ends_at) : null;
      const days = ends ? Math.ceil((ends.getTime() - Date.now()) / 86400000) : null;
      const paidAt = match ? match.created_at : null;
      return {
        name: g.user_name || "", email: g.user_email || "", scope: g.scope || "",
        source: g.source || "", startsAt: g.starts_at || null, endsAt: g.ends_at || null,
        days: days, amount: match ? Number(match.price_egp || 0) : null,
        paidAt: paidAt, payMonth: cairoMonthKey(paidAt || g.starts_at),
        code: code ? code.code : "", codeStatus: codeStateLabel(code), orphan: false
      };
    });
    payments.forEach(r => {
      const key = String(r.email || "").toLowerCase() + "|" + String(r.scope || "");
      if (opened[key]) return;
      out.push({
        name: r.name || "", email: r.email || "", scope: r.scope || "", source: "payment",
        startsAt: null, endsAt: null, days: null, amount: Number(r.price_egp || 0),
        paidAt: r.created_at, payMonth: cairoMonthKey(r.created_at),
        code: "", codeStatus: "—", orphan: true
      });
    });
    return out;
  }

  function fillFilters() {
    const monthSel = $(`${p}-month`);
    const scopeSel = $(`${p}-scope`);
    const months = Array.from(new Set(allRows.map(r => r.payMonth).filter(Boolean))).sort().reverse();
    const scopes = Array.from(new Set(allRows.map(r => r.scope).filter(Boolean)));
    monthSel.innerHTML = '<option value="">كل الشهور</option>' + months.map(m => `<option value="${esc(m)}">${esc(monthLabel(m))}</option>`).join("");
    scopeSel.innerHTML = '<option value="">كل المواد</option>' + scopes.map(s => `<option value="${esc(s)}">${esc(bankLabel(s))}</option>`).join("");
  }

  function render() {
    const host = $(`${p}-list`);
    const month = ($(`${p}-month`) || {}).value || "";
    const scope = ($(`${p}-scope`) || {}).value || "";
    const q = (($(`${p}-search`) || {}).value || "").trim().toLowerCase();

    const rows = allRows.filter(r => {
      if (month && r.payMonth !== month) return false;
      if (scope && r.scope !== scope) return false;
      if (q) {
        const hay = [r.name, r.email, r.code].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    $(`${p}-cActive`).textContent = num(allRows.filter(r => r.days != null && r.days > 0).length);
    $(`${p}-cPaid`).textContent = moneyEgp(totals.paid);
    $(`${p}-cOrphan`).textContent = num(allRows.filter(r => r.orphan).length);
    $(`${p}-cCodes`).textContent = num(allRows.filter(r => r.code).length);

    if (!allRows.length) {
      host.innerHTML = '<div class="notice">مفيش حسابات مفتوحة ولا مدفوعات لحد الآن. أول ما حد يفتح بنك (بكود أو فتح يدوي) أو يتأكد طلب دفع، هيظهر هنا.</div>';
      return;
    }
    if (!rows.length) {
      host.innerHTML = '<div class="notice">مفيش نتائج بالفلاتر دي.</div>';
      return;
    }

    rows.sort((a, b) => new Date(b.paidAt || b.startsAt || 0) - new Date(a.paidAt || a.startsAt || 0));

    host.innerHTML = rows.map(r => {
      const active = r.days != null && r.days > 0;
      const badge = r.orphan
        ? { text: "دفع من غير فتح", cls: "bad" }
        : active ? { text: "نشط", cls: "ok" } : { text: "منتهي", cls: "bad" };
      const sourceText = r.orphan ? "طلب دفع مؤكد"
        : r.source === "manual" ? "فتح يدوي"
        : r.code ? "بكود اشتراك" : "بكود";
      return `<article class="st-card">
        <div class="st-top">
          <div>
            <div class="st-name">${esc(r.name || "من غير اسم")}</div>
            <div class="st-mail" dir="ltr">${esc(r.email || "—")}</div>
          </div>
          <span class="st-badge ${badge.cls}">${badge.text}</span>
        </div>
        <div class="st-meta">
          <span class="st-chip">${esc(bankLabel(r.scope))}</span>
          <span class="st-chip">${r.amount == null ? "مبلغ مش مسجل" : esc(moneyEgp(r.amount))}</span>
          <span class="st-chip">${r.paidAt ? "دفع " + esc(fmtDay(r.paidAt)) : "فتح " + esc(fmtDay(r.startsAt))}</span>
          <span class="st-chip">${esc(sourceText)}</span>
          <span class="st-chip">${r.code ? "كود " + esc(r.codeStatus) + " (" + esc(r.code) + ")" : "كود: —"}</span>
          <span class="st-chip">${r.days == null ? "—" : (r.days > 0 ? "فاضل " + num(r.days) + " يوم" : "خلص من " + num(Math.abs(r.days)) + " يوم")}</span>
        </div>
        <div class="st-foot"><div class="smallmuted">${r.endsAt ? "الفتح لحد " + esc(fmtDay(r.endsAt)) : "مفيش فتح مسجل على الحساب ده"}</div></div>
      </article>`;
    }).join("");
  }

  async function load() {
    note(`${p}-msg`, "");
    $(`${p}-list`).innerHTML = '<div class="smallmuted">بتحميل…</div>';
    try {
      const [g, pay, codes, sales] = await Promise.all([
        sb.rpc("admin_list_grants", { p_search: null }),
        sb.rpc("admin_list_payment_requests", { p_status: null }),
        sb.rpc("admin_list_codes", { p_search: null }),
        sb.rpc("admin_list_sales", { p_limit: 2000 })
      ]);
      if (g.error) throw g.error;
      const grants = g.data || [];
      const payments = pay.error ? [] : (pay.data || []).filter(r => r.status === "approved");
      const codeRows = codes.error ? [] : (codes.data || []);
      if (pay.error) note(`${p}-msg`, "مش قادر أقرا طلبات الدفع: " + describe(pay.error), "error");
      totals.paid = payments.reduce((sum, r) => sum + Number(r.price_egp || 0), 0);
      totals.payments = payments.length;
      allRows = buildRows(grants, payments, codeRows);
      const saleRows = (sales && !sales.error ? (sales.data || []) : []).map(s => ({
        name: s.buyer_name || "", email: s.buyer_phone || "", scope: s.scope || "",
        source: "sale", startsAt: null, endsAt: null, days: null,
        amount: Number(s.price_egp || 0), paidAt: s.sold_at, payMonth: cairoMonthKey(s.sold_at),
        code: s.code || "", codeStatus: "اتبيع من شاشة البيع", orphan: false, sale: true
      }));
      allRows = allRows.concat(saleRows);
      totals.paid += saleRows.reduce((a, r) => a + Number(r.amount || 0), 0);
      fillFilters();
      render();
    } catch (e) {
      $(`${p}-list`).innerHTML = `<div class="notice error">${esc(describe(e))}</div>`;
    }
  }

  $(`${p}-refresh`).addEventListener("click", load);
  [`${p}-month`, `${p}-scope`].forEach(id => { const el = $(id); if (el) el.addEventListener("change", render); });
  const search = $(`${p}-search`);
  if (search) search.addEventListener("input", () => { clearTimeout(load._t); load._t = setTimeout(render, 250); });

  load();
  return { load: load };
}

function mountRevenue(container) {
  const p = "rv";

  container.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">الدخل الشهري</h2>
          <div class="smallmuted">أرقام من طلبات الدفع المؤكدة بس — مفيش أرقام تقديرية.</div></div>
        <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
      </div>
      <div class="stats-grid">
        <article class="stat-card"><span>دخل الشهر الحالي</span><strong id="${p}-now">—</strong><small id="${p}-nowSub">—</small></article>
        <article class="stat-card"><span>الشهر اللي فات</span><strong id="${p}-prev">—</strong><small id="${p}-prevSub">—</small></article>
        <article class="stat-card"><span>الفرق</span><strong id="${p}-diff">—</strong><small id="${p}-diffSub">—</small></article>
        <article class="stat-card"><span>إجمالي كل الشهور</span><strong id="${p}-total">—</strong><small id="${p}-totalSub">—</small></article>
      </div>
      <div id="${p}-msg"></div>
    </section>

    <section class="card">
      <h2 style="margin:0 0 4px">آخر ٦ شهور</h2>
      <div class="smallmuted" style="margin-bottom:14px">الطول بالنسبة لأعلى شهر في الستة.</div>
      <div id="${p}-bars" style="display:flex;align-items:flex-end;gap:10px;height:190px;overflow-x:auto;padding-bottom:6px"></div>
    </section>

    <section class="card">
      <h2 style="margin:0 0 4px">تفصيل بالمادة</h2>
      <div class="smallmuted" style="margin-bottom:12px">الشهر الحالي مقابل إجمالي كل الشهور.</div>
      <div id="${p}-scopes" style="overflow-x:auto"></div>
    </section>`;

  function barChart(months, values) {
    const host = $(`${p}-bars`);
    const max = Math.max.apply(null, values.concat([1]));
    host.innerHTML = months.map((m, i) => {
      const v = values[i] || 0;
      const h = Math.max(v > 0 ? 8 : 2, Math.round((v / max) * 150));
      const on = i === months.length - 1;
      return `<div style="flex:1 1 0;min-width:58px;text-align:center">
        <div style="font-size:12px;margin-bottom:6px;white-space:nowrap">${v ? esc(num(v)) : "٠"}</div>
        <div style="height:${h}px;border-radius:8px 8px 4px 4px;background:${on ? "linear-gradient(180deg,var(--gold),var(--gold2))" : "rgba(233,196,106,.32)"}"></div>
        <div class="smallmuted" style="margin-top:6px;font-size:11px;white-space:nowrap">${esc(monthLabel(m))}</div>
      </div>`;
    }).join("");
  }

  async function load() {
    note(`${p}-msg`, "");
    try {
      const { data, error } = await sb.rpc("admin_list_payment_requests", { p_status: null });
      if (error) throw error;
      const salesRes = await sb.rpc("admin_list_sales", { p_limit: 2000 });
      const saleRows = (salesRes && !salesRes.error ? (salesRes.data || []) : []).map(s => ({
        status: "approved", created_at: s.sold_at, price_egp: s.price_egp, scope: s.scope, sale: true
      }));
      const approved = (data || []).filter(r => r.status === "approved").concat(saleRows);
      const byMonth = {};
      const byScope = {};
      approved.forEach(r => {
        const key = cairoMonthKey(r.created_at);
        const amount = Number(r.price_egp || 0);
        if (!byMonth[key]) byMonth[key] = { sum: 0, count: 0 };
        byMonth[key].sum += amount;
        byMonth[key].count += 1;
        const s = r.scope || "*";
        if (!byScope[s]) byScope[s] = { now: { sum: 0, count: 0 }, all: { sum: 0, count: 0 } };
        byScope[s].all.sum += amount;
        byScope[s].all.count += 1;
      });

      const nowKey = cairoMonthKey(new Date().toISOString());
      const nowDate = new Date();
      const prevDate = new Date(nowDate.getFullYear(), nowDate.getMonth() - 1, 15);
      const prevKey = cairoMonthKey(prevDate.toISOString());

      approved.forEach(r => {
        const key = cairoMonthKey(r.created_at);
        const s = r.scope || "*";
        if (key === nowKey) { byScope[s].now.sum += Number(r.price_egp || 0); byScope[s].now.count += 1; }
      });

      const nowSum = (byMonth[nowKey] || { sum: 0 }).sum;
      const prevSum = (byMonth[prevKey] || { sum: 0 }).sum;
      const totalSum = approved.reduce((a, r) => a + Number(r.price_egp || 0), 0);

      $(`${p}-now`).textContent = moneyEgp(nowSum);
      $(`${p}-nowSub`).textContent = num((byMonth[nowKey] || { count: 0 }).count) + " دفعة — " + monthLabel(nowKey);
      $(`${p}-prev`).textContent = moneyEgp(prevSum);
      $(`${p}-prevSub`).textContent = num((byMonth[prevKey] || { count: 0 }).count) + " دفعة — " + monthLabel(prevKey);
      $(`${p}-total`).textContent = moneyEgp(totalSum);
      $(`${p}-totalSub`).textContent = num(approved.length) + " دفعة مؤكدة";

      const diff = nowSum - prevSum;
      $(`${p}-diff`).textContent = (diff > 0 ? "+" : diff < 0 ? "−" : "") + moneyEgp(Math.abs(diff));
      let pct = "—";
      if (prevSum > 0) pct = Math.round((diff / prevSum) * 100) + "%";
      else if (nowSum > 0) pct = "أول شهر فيه دخل";
      $(`${p}-diffSub`).textContent = pct;

      const months = [];
      for (let i = 5; i >= 0; i -= 1) {
        const d = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 15);
        months.push(cairoMonthKey(d.toISOString()));
      }
      barChart(months, months.map(m => (byMonth[m] || { sum: 0 }).sum));

      const scopeKeys = Object.keys(byScope);
      if (!scopeKeys.length) {
        $(`${p}-scopes`).innerHTML = '<div class="notice">مفيش مدفوعات مؤكدة لحد الآن، فمفيش تفصيل بالمادة. الفتح اليدوي والأكواد مش مسجل عليهم مبلغ، عشان كده مش داخلين في الدخل.</div>';
      } else {
        scopeKeys.sort((a, b) => byScope[b].all.sum - byScope[a].all.sum);
        $(`${p}-scopes`).innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:13.5px">
          <thead><tr style="text-align:right">
            <th style="padding:8px;border-bottom:1px solid var(--line)">المادة</th>
            <th style="padding:8px;border-bottom:1px solid var(--line)">الشهر الحالي</th>
            <th style="padding:8px;border-bottom:1px solid var(--line)">عدد</th>
            <th style="padding:8px;border-bottom:1px solid var(--line)">إجمالي</th>
            <th style="padding:8px;border-bottom:1px solid var(--line)">عدد</th>
          </tr></thead>
          <tbody>${scopeKeys.map(s => `<tr>
            <td style="padding:8px;border-bottom:1px solid var(--line)">${esc(bankLabel(s))}</td>
            <td style="padding:8px;border-bottom:1px solid var(--line)">${esc(moneyEgp(byScope[s].now.sum))}</td>
            <td style="padding:8px;border-bottom:1px solid var(--line)">${num(byScope[s].now.count)}</td>
            <td style="padding:8px;border-bottom:1px solid var(--line)">${esc(moneyEgp(byScope[s].all.sum))}</td>
            <td style="padding:8px;border-bottom:1px solid var(--line)">${num(byScope[s].all.count)}</td>
          </tr>`).join("")}</tbody>
        </table>`;
      }

      if (!approved.length) {
        note(`${p}-msg`, "مفيش طلبات دفع مؤكدة لحد الآن. أول ما تأكد طلب من «طلبات الدفع» هيتحسب هنا على طول.", "");
      }
    } catch (e) {
      $(`${p}-msg`).innerHTML = `<div class="notice error">${esc(describe(e))}</div>`;
    }
  }

  $(`${p}-refresh`).addEventListener("click", load);
  load();
  return { load: load };
}

/* =================  العروض (بانر للطالب)  =================
   العروض بتتخزن في نفس جدول ads بplacement يبدأ بـ "offer:"
   وبعده الصفحات: all / home / lesson / banks / exams أو اسم صفحة.
   محرك الإعلانات في ads.js هو اللي بيرسم البانر للطالب. */
const OFFER_GROUPS = [
  ["all", "كل الصفحات"],
  ["home", "الصفحة الرئيسية"],
  ["lesson", "صفحات الدروس"],
  ["banks", "بنوك الأسئلة"],
  ["exams", "الاختبارات"]
];

function offerStatus(ad) {
  const now = new Date();
  if (ad.active !== true) return { text: "موقوف", cls: "bad" };
  if (String(ad.status || "") !== "published") return { text: "مسودة", cls: "" };
  if (ad.start_at && new Date(ad.start_at) > now) return { text: "لسه مبدأش", cls: "" };
  if (ad.end_at) {
    const end = new Date(ad.end_at);
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(ad.end_at))) end.setHours(23, 59, 59, 999);
    if (now > end) return { text: "منتهي", cls: "bad" };
  }
  return { text: "شغال", cls: "ok" };
}

function mountOffers(container) {
  const p = "of";
  let currentImage = "";
  let cache = [];

  container.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0" id="${p}-formTitle">عرض جديد</h2>
          <div class="smallmuted">بانر بيظهر للطالب في الصفحات اللي تختارها، بيختفي لوحده بعد تاريخ النهاية، والطالب يقدر يقفله.</div></div>
      </div>
      <form id="${p}-form">
        <input id="${p}-id" type="hidden">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px">
          <label class="smallmuted">عنوان العرض *<input id="${p}-title" maxlength="90" required placeholder="مثال: عرض الافتتاح"></label>
          <label class="smallmuted">لينك الزرار (اختياري)<input id="${p}-link" type="url" placeholder="https://..."></label>
          <label class="smallmuted">من تاريخ<input id="${p}-start" type="date"></label>
          <label class="smallmuted">لتاريخ<input id="${p}-end" type="date"></label>
        </div>
        <label class="smallmuted" style="display:block;margin-top:12px">نص العرض<textarea id="${p}-desc" maxlength="300" rows="3" placeholder="سطر أو اتنين يوضحوا العرض"></textarea></label>
        <div style="margin-top:12px">
          <label class="smallmuted">صورة العرض (اختياري)<input id="${p}-file" type="file" accept="image/*"></label>
          <div id="${p}-imgwrap" style="margin-top:8px;display:none;align-items:center;gap:10px">
            <img id="${p}-img" style="max-width:200px;border-radius:10px" alt="">
            <button class="st-btn danger" id="${p}-imgclear" type="button">شيل الصورة</button>
          </div>
        </div>
        <div style="margin-top:14px">
          <div class="smallmuted" style="margin-bottom:6px">الصفحات اللي يظهر فيها</div>
          <div style="display:flex;flex-wrap:wrap;gap:12px" id="${p}-groups">
            ${OFFER_GROUPS.map(([v, l]) => `<label style="display:flex;align-items:center;gap:6px"><input type="checkbox" data-group="${v}"> ${l}</label>`).join("")}
          </div>
          <label class="smallmuted" style="display:block;margin-top:10px">صفحات معينة (أسماء الصفحات من غير .html ومفصولة بفاصلة)
            <input id="${p}-pages" placeholder="مثال: lesson3-explained, physics">
          </label>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:14px;align-items:center">
          <button class="btn" id="${p}-save" type="submit">حفظ العرض</button>
          <button class="btn secondary" id="${p}-cancel" type="button" style="display:none">إلغاء التعديل</button>
          <label class="smallmuted" style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="${p}-active" checked> مفعّل</label>
          <label class="smallmuted" style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="${p}-published" checked> منشور</label>
        </div>
        <div id="${p}-msg" style="margin-top:10px"></div>
      </form>
    </section>

    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">العروض الحالية</h2><div class="smallmuted">«شغال» = منشور ومفعّل وداخل التاريخ، وده اللي الطالب بيشوفه.</div></div>
        <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
      </div>
      <div id="${p}-list"><div class="smallmuted">بتحميل…</div></div>
    </section>`;

  function tokensOf(ad) {
    const raw = String((ad && ad.placement) || "");
    if (raw.indexOf("offer:") !== 0) return [];
    return raw.slice(6).split(",").map(s => s.trim()).filter(Boolean);
  }

  function showImage(url) {
    currentImage = url || "";
    const wrap = $(`${p}-imgwrap`);
    const img = $(`${p}-img`);
    if (currentImage) { img.src = currentImage; wrap.style.display = "flex"; }
    else { img.removeAttribute("src"); wrap.style.display = "none"; }
  }

  function reset() {
    $(`${p}-form`).reset();
    $(`${p}-id`).value = "";
    $(`${p}-active`).checked = true;
    $(`${p}-published`).checked = true;
    document.querySelectorAll(`#${p}-groups input`).forEach(cb => { cb.checked = false; });
    showImage("");
    $(`${p}-formTitle`).textContent = "عرض جديد";
    $(`${p}-cancel`).style.display = "none";
  }

  async function shrinkImage(file) {
    if (!/^image\//.test(file.type || "")) throw new Error("الملف لازم يكون صورة.");
    if (file.size <= 700 * 1024) return file;
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("مش قادر أقرا الصورة."));
      el.src = URL.createObjectURL(file);
    });
    const maxW = 1200;
    const scale = Math.min(1, maxW / (img.naturalWidth || maxW));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round((img.naturalWidth || maxW) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || maxW) * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(res => canvas.toBlob(res, "image/jpeg", 0.85));
    URL.revokeObjectURL(img.src);
    return blob || file;
  }

  async function uploadImage(file) {
    const blob = await shrinkImage(file);
    const type = String(blob.type || "image/jpeg");
    const ext = /png|webp|gif|jpeg|jpg/.test(type.split("/")[1] || "") ? type.split("/")[1].replace("jpeg", "jpg") : "jpg";
    const path = "offer-" + (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())) + "." + ext;
    const { error } = await sb.storage.from("ad-images").upload(path, blob, { cacheControl: "3600", contentType: type, upsert: false });
    if (error) throw error;
    const { data } = sb.storage.from("ad-images").getPublicUrl(path);
    if (!data || !data.publicUrl) throw new Error("اترفعت الصورة بس مفيش رابط.");
    return data.publicUrl;
  }

  async function load() {
    const host = $(`${p}-list`);
    host.innerHTML = '<div class="smallmuted">بتحميل…</div>';
    try {
      const { data, error } = await sb.from("ads").select("*").like("placement", "offer:%").order("created_at", { ascending: false });
      if (error) throw error;
      cache = data || [];
      if (!cache.length) {
        host.innerHTML = '<div class="notice">مفيش عروض لحد الآن. اعمل أول عرض من الفورم فوق.</div>';
        return;
      }
      host.innerHTML = cache.map(ad => {
        const st = offerStatus(ad);
        const tokens = tokensOf(ad);
        const pagesText = tokens.map(t => {
          const g = OFFER_GROUPS.find(x => x[0] === t);
          return g ? g[1] : t;
        }).join(" · ") || "—";
        return `<article class="st-card">
          <div class="st-top">
            <div>
              <div class="st-name">${esc(ad.title || "عرض")}</div>
              <div class="st-mail">${esc(ad.description || "")}</div>
            </div>
            <span class="st-badge ${st.cls}">${st.text}</span>
          </div>
          <div class="st-meta">
            <span class="st-chip">${esc(pagesText)}</span>
            <span class="st-chip">من ${esc(ad.start_at || "—")}</span>
            <span class="st-chip">لحد ${esc(ad.end_at || "مفتوح")}</span>
          </div>
          <div class="st-foot" style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="st-btn" data-edit="${esc(ad.id)}" type="button">تعديل</button>
            <button class="st-btn ${ad.active ? "danger" : "ok"}" data-toggle="${esc(ad.id)}" type="button">${ad.active ? "إيقاف" : "تشغيل"}</button>
            <button class="st-btn danger" data-del="${esc(ad.id)}" type="button">حذف</button>
          </div>
        </article>`;
      }).join("");

      host.querySelectorAll("[data-edit]").forEach(btn => btn.addEventListener("click", () => edit(btn.dataset.edit)));
      host.querySelectorAll("[data-toggle]").forEach(btn => btn.addEventListener("click", () => toggle(btn.dataset.toggle)));
      host.querySelectorAll("[data-del]").forEach(btn => btn.addEventListener("click", () => remove(btn.dataset.del)));
    } catch (e) {
      host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`;
    }
  }

  function edit(id) {
    const ad = cache.find(a => String(a.id) === String(id));
    if (!ad) return;
    $(`${p}-id`).value = ad.id;
    $(`${p}-title`).value = ad.title || "";
    $(`${p}-desc`).value = ad.description || "";
    $(`${p}-link`).value = ad.link_url || "";
    $(`${p}-start`).value = String(ad.start_at || "").slice(0, 10);
    $(`${p}-end`).value = String(ad.end_at || "").slice(0, 10);
    $(`${p}-active`).checked = ad.active === true;
    $(`${p}-published`).checked = String(ad.status || "") === "published";
    if ($(`${p}-file`)) $(`${p}-file`).value = "";
    showImage(ad.image_url || "");
    const tokens = tokensOf(ad);
    document.querySelectorAll(`#${p}-groups input`).forEach(cb => {
      cb.checked = tokens.indexOf(cb.dataset.group) !== -1;
    });
    $(`${p}-pages`).value = tokens.filter(t => OFFER_GROUPS.every(g => g[0] !== t)).join(", ");
    $(`${p}-formTitle`).textContent = "تعديل العرض";
    $(`${p}-cancel`).style.display = "inline-flex";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggle(id) {
    const ad = cache.find(a => String(a.id) === String(id));
    if (!ad) return;
    try {
      const { error } = await sb.from("ads").update({ active: ad.active !== true, updated_at: new Date().toISOString() }).eq("id", ad.id);
      if (error) throw error;
      toast(ad.active ? "اتوقف العرض" : "اتشغل العرض");
      await load();
    } catch (e) { toast(describe(e), "error"); }
  }

  async function remove(id) {
    if (!confirm("تحذف العرض ده؟")) return;
    try {
      const { error } = await sb.from("ads").delete().eq("id", id);
      if (error) throw error;
      toast("اتحذف العرض");
      await load();
    } catch (e) { toast(describe(e), "error"); }
  }

  $(`${p}-file`).addEventListener("change", () => {
    const file = $(`${p}-file`).files && $(`${p}-file`).files[0];
    if (file) showImage(URL.createObjectURL(file));
  });
  $(`${p}-imgclear`).addEventListener("click", () => { $(`${p}-file`).value = ""; showImage(""); });
  $(`${p}-cancel`).addEventListener("click", reset);
  $(`${p}-refresh`).addEventListener("click", load);

  $(`${p}-form`).addEventListener("submit", async event => {
    event.preventDefault();
    const btn = $(`${p}-save`);
    note(`${p}-msg`, "");
    const title = ($(`${p}-title`).value || "").trim();
    if (!title) { note(`${p}-msg`, "اكتب عنوان العرض.", "error"); return; }
    const link = ($(`${p}-link`).value || "").trim();
    if (link && !/^https:\/\//i.test(link)) { note(`${p}-msg`, "لينك الزرار لازم يبدأ بـ https://", "error"); return; }
    const start = $(`${p}-start`).value || "";
    const end = $(`${p}-end`).value || "";
    if (start && end && end < start) { note(`${p}-msg`, "تاريخ النهاية لازم يكون بعد البداية.", "error"); return; }

    const tokens = [];
    document.querySelectorAll(`#${p}-groups input`).forEach(cb => { if (cb.checked) tokens.push(cb.dataset.group); });
    ($(`${p}-pages`).value || "").split(",").forEach(v => {
      const t = v.trim().replace(/\.html?$/i, "").replace(/^\/+/, "");
      if (t && tokens.indexOf(t) === -1) tokens.push(t);
    });
    if (!tokens.length) { note(`${p}-msg`, "اختار صفحة واحدة على الأقل للعرض.", "error"); return; }

    btn.disabled = true;
    note(`${p}-msg`, "بنحفظ…");
    try {
      let imageUrl = currentImage;
      const file = $(`${p}-file`).files && $(`${p}-file`).files[0];
      if (file) {
        note(`${p}-msg`, "بنرفع الصورة…");
        imageUrl = await uploadImage(file);
      }
      const payload = {
        title: title,
        description: ($(`${p}-desc`).value || "").trim(),
        image_url: imageUrl || null,
        link_url: link || null,
        placement: "offer:" + tokens.join(","),
        start_at: start || null,
        end_at: end || null,
        status: $(`${p}-published`).checked ? "published" : "draft",
        active: $(`${p}-active`).checked,
        updated_at: new Date().toISOString()
      };
      const id = $(`${p}-id`).value;
      if (id) {
        const { error } = await sb.from("ads").update(payload).eq("id", id);
        if (error) throw error;
        toast("اتحفظ العرض");
        logAction("تعديل عرض", title, payload.placement);
      } else {
        const { error } = await sb.from("ads").insert(payload);
        if (error) throw error;
        toast("اتضاف العرض");
        logAction("إضافة عرض", title, payload.placement);
      }
      reset();
      note(`${p}-msg`, "اتحفظ. لو مفعّل ومنشور وداخل التاريخ، الطالب هيشوفه في الصفحات المختارة.", "success");
      await load();
    } catch (e) {
      note(`${p}-msg`, describe(e), "error");
    }
    btn.disabled = false;
  });

  load();
  return { load: load };
}

/* =================  التشغيل  ================= */
let booted = false;

/* =================  أكواد الاشتراك  ================= */
const TRACK_LABEL = { sci_general: "علمي عام", lit_general: "أدبي عام", sci_azhar: "علمي أزهر", lit_azhar: "أدبي أزهر" };
const GRADE_LABEL = { g3: "الثالث الثانوي", g2: "الثاني الثانوي", g1: "الأول الثانوي" };
const TRACK_OPTIONS = [["sci_general", "علمي عام"], ["lit_general", "أدبي عام"], ["sci_azhar", "علمي أزهر"], ["lit_azhar", "أدبي أزهر"]];

const BANKS = [
  ["*", "كل البنوك"],
  ["exams", "الاختبارات"],
  ["math-official-exams", "امتحانات الرياضيات الرسمية"],
  ["adab-question-bank", "الأدب"],
  ["arabic-question-bank", "اللغة العربية"],
  ["arabic-aam-question-bank", "العربي (عام)"],
  ["balagha-question-bank", "البلاغة"],
  ["biology-question-bank", "الأحياء"],
  ["chemistry-question-bank", "الكيمياء"],
  ["english-question-bank", "الإنجليزية"],
  ["english-islamic-question-bank", "إسلاميك (إنجليزي)"],
  ["fiqh-question-bank", "الفقه"],
  ["french-question-bank", "الفرنسية"],
  ["geography-question-bank", "الجغرافيا"],
  ["geology-question-bank", "الجيولوجيا"],
  ["hadith-question-bank", "الحديث"],
  ["history-question-bank", "التاريخ"],
  ["inshaa-question-bank", "الإنشاء"],
  ["mirath-question-bank", "الميراث"],
  ["mutalaa-question-bank", "المطالعة"],
  ["math-question-bank", "بنك أسئلة الرياضيات"],
  ["nahw-question-bank", "النحو"],
  ["question-bank", "بنك أسئلة الفيزياء"],
  ["sarf-question-bank", "الصرف"],
  ["statistics-question-bank", "الإحصاء"],
  ["tafsir-question-bank", "التفسير"],
  ["quran-question-bank", "القرآن"],
  ["tawheed-question-bank", "التوحيد"],
  ["nusus-appendix", "ملحق تدريبات النصوص"],
  ["physics-summaries", "مختصرات الفيزياء"],
  ["chemistry-summaries", "مختصرات الكيمياء"],
  ["biology-summaries", "مختصرات الأحياء"],
  ["math-summaries", "مختصرات الرياضيات"],
  ["english-summaries", "مختصرات الإنجليزية"],
  ["french-summaries", "مختصرات الفرنسية"],
  ["arabic-aam-summaries", "مختصرات العربي (عام)"],
  ["nahw-summaries", "مختصرات النحو"],
  ["sarf-summaries", "مختصرات الصرف"],
  ["balagha-summaries", "مختصرات البلاغة"],
  ["adab-summaries", "مختصرات الأدب"],
  ["inshaa-summaries", "مختصرات الإنشاء"],
  ["mutalaa-summaries", "مختصرات المطالعة"],
  ["history-summaries", "مختصرات التاريخ"],
  ["geography-summaries", "مختصرات الجغرافيا"],
  ["statistics-summaries", "مختصرات الإحصاء"],
  ["tafsir-summaries", "مختصرات التفسير"],
  ["fiqh-summaries", "مختصرات الفقه"],
  ["hadith-summaries", "مختصرات الحديث"],
  ["tawheed-summaries", "مختصرات التوحيد"],
  ["mirath-summaries", "مختصرات الميراث"]
];

/* أسماء الملازم: بتتجاب من booklets.json اللي صفحة الملازم بتقرا منه،
   فأي ملزمة جديدة بتظهر باسمها العربي في طلبات الدفع والدخل من غير أي تعديل هنا */
const BOOKLET_TITLES = {};
fetch("booklets.json", { cache: "no-store" })
  .then(r => r.json())
  .then(rows => { (Array.isArray(rows) ? rows : []).forEach(b => { if (b && b.id && b.title) BOOKLET_TITLES["booklet:" + b.id] = b.title; }); })
  .catch(() => {});

function bankLabel(scope) {
  const hit = BANKS.find(b => b[0] === scope);
  if (hit) return hit[1];
  if (scope === "*") return "كل البنوك";
  if (scope === "booklets") return "كل الملازم";
  if (scope && BOOKLET_TITLES[scope]) return BOOKLET_TITLES[scope];
  if (scope && scope.indexOf("booklet:") === 0) return "ملزمة";
  return scope;
}

function mountCodes(container) {
  const p = "cd";
  const scopeOptions = BANKS.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");

  container.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">توليد أكواد</h2><div class="smallmuted">كل كود بيتفتح على حساب واحد بس، ويفتح البنك لمدة المحددة من أول استخدام.</div></div>
      </div>
      <div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:12px">
        <label class="smallmuted">عدد الأكواد<input id="${p}-count" type="number" min="1" max="200" value="10"></label>
        <label class="smallmuted">البنك<select id="${p}-scope">${scopeOptions}</select></label>
        <label class="smallmuted">مدة الفتح (يوم)<input id="${p}-days" type="number" min="1" max="3650" value="30"></label>
        <label class="smallmuted">ملاحظة (اختياري)<input id="${p}-note" type="text" placeholder="مثال: دفعة ١٨ ديسمبر"></label>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" id="${p}-gen" type="button">توليد</button>
        <button class="btn secondary" id="${p}-copy" type="button" style="display:none">نسخ الأكواد</button>
      </div>
      <div id="${p}-msg" style="margin-top:10px"></div>
      <textarea id="${p}-out" readonly dir="ltr" rows="6" style="display:none;margin-top:12px;font-family:monospace"></textarea>
    </section>

    <section class="card">
      <h2 style="margin:0 0 4px">فتح يدوي لحساب</h2>
      <div class="smallmuted" style="margin-bottom:12px">لما حد يدفع ويقولك على طول، افتح له من غير كود.</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:12px">
        <label class="smallmuted">إيميل الطالب<input id="${p}-m-email" type="email" dir="ltr" placeholder="student@example.com"></label>
        <label class="smallmuted">البنك<select id="${p}-m-scope">${scopeOptions}</select></label>
        <label class="smallmuted">مدة الفتح (يوم)<input id="${p}-m-days" type="number" min="1" max="3650" value="30"></label>
      </div>
      <button class="btn" id="${p}-grant" type="button">افتح للحساب</button>
      <div id="${p}-gmsg" style="margin-top:10px"></div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">البنوك مدفوع ولا مجاني</h2><div class="smallmuted">الافتراضي مدفوع. لو خليت البنك مجاني، كل الطلاب هيفتحوه من غير كود.</div></div>
        <button class="btn secondary" id="${p}-brefresh" type="button">تحديث</button>
      </div>
      <div id="${p}-banks"><div class="smallmuted">بتحميل…</div></div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">الأكواد</h2><div class="smallmuted">كل الأكواد اللي اتولدت وحالتها.</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
          <button class="btn danger" id="${p}-cdel" type="button">حذف الملغية والمنتهية</button>
        </div>
      </div>
      <div id="${p}-list"><div class="smallmuted">بتحميل…</div></div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">الفتح الحالي</h2><div class="smallmuted">مين عنده فتح دلوقتي (بكود أو يدوي) ولامتى.</div></div>
        <button class="btn secondary" id="${p}-grefresh" type="button">تحديث</button>
      </div>
      <div id="${p}-grants"><div class="smallmuted">بتحميل…</div></div>
    </section>`;

  function fmtDate(v) {
    if (!v) return "—";
    try { return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit" }); }
    catch (e) { return "—"; }
  }

  function codeState(r) {
    if (r.revoked) return { text: "ملغي", cls: "bad" };
    if (r.used_by_email) return { text: "مستخدم", cls: "ok" };
    if (r.expires_at && new Date(r.expires_at) < new Date()) return { text: "منتهي", cls: "bad" };
    return { text: "متاح", cls: "" };
  }

  async function loadCodes() {
    const host = $(`${p}-list`);
    host.innerHTML = '<div class="smallmuted">بتحميل…</div>';
    try {
      const { data, error } = await sb.rpc("admin_list_codes", { p_search: null });
      if (error) throw error;
      const rows = data || [];
      const salesRes = await sb.rpc("admin_list_sales", { p_limit: 500 });
      const saleMap = {};
      if (!salesRes.error) (salesRes.data || []).forEach(s => { saleMap[s.code] = s; });
      if (!rows.length) { host.innerHTML = '<div class="notice">مفيش أكواد لسه. ولّد أول دفعة من فوق.</div>'; return; }
      host.innerHTML = rows.map(r => {
        const st = codeState(r);
        const sale = saleMap[r.code];
        return `<article class="st-card">
          <div class="st-top">
            <div>
              <div class="st-name" dir="ltr" style="font-family:monospace;letter-spacing:1px">${esc(r.code)}</div>
              <div class="st-mail">${esc(bankLabel(r.scope))}${r.note ? " · " + esc(r.note) : ""}</div>
            </div>
            <span class="st-badge ${st.cls}">${st.text}</span>
          </div>
          <div class="st-meta">
            <span class="st-chip">اتعمل ${fmtDate(r.created_at)}</span>
            <span class="st-chip">مدة الفتح ${num(r.grant_days)} يوم</span>
            ${r.used_by_email ? `<span class="st-chip" dir="ltr">${esc(r.used_by_email)}</span>` : ""}
            ${r.used_at ? `<span class="st-chip">اتستخدم ${fmtDate(r.used_at)}</span>` : ""}
            ${sale ? `<span class="st-chip" style="border-color:var(--gold);color:var(--gold)">اتبيع · ${esc(moneyEgp(sale.price_egp))} · ${esc(SALE_METHOD_AR[sale.method] || "")}</span>` : ""}
          </div>
          <div class="st-foot">
            <div class="smallmuted">${r.expires_at ? "صلاحية الكود لحد " + fmtDate(r.expires_at) : "الكود مفتوح للاستخدام"}</div>
            ${r.revoked ? "" : `<button class="st-btn danger" data-revoke="${esc(r.code)}" type="button">إلغاء الكود</button>`}
          </div>
        </article>`;
      }).join("");

      host.querySelectorAll("[data-revoke]").forEach(btn => {
        btn.addEventListener("click", async () => {
          if (!confirm("تلغي الكود ده؟")) return;
          btn.disabled = true;
          try {
            const { error } = await sb.rpc("admin_revoke_code", { p_code: btn.dataset.revoke });
            if (error) throw error;
            toast("اتلغى الكود");
            await loadCodes();
          } catch (e) { btn.disabled = false; toast(describe(e), "error"); }
        });
      });
    } catch (e) { host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`; }
  }

  async function loadBanks() {
    const host = $(`${p}-banks`);
    try {
      const { data, error } = await sb.rpc("admin_list_bank_settings");
      if (error) throw error;
      const map = {};
      (data || []).forEach(r => { map[r.scope] = r.is_paid; });
      host.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">` +
        BANKS.filter(b => b[0] !== "*").map(([scope, label]) => {
          const paid = scope === "nusus-appendix" ? map[scope] === true : map[scope] !== false;
          return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px solid var(--line);border-radius:10px;padding:8px 10px">
            <span>${esc(label)}</span>
            <button class="st-btn ${paid ? "danger" : "ok"}" data-bank="${esc(scope)}" data-paid="${paid ? "0" : "1"}" type="button">${paid ? "مدفوع" : "مجاني"}</button>
          </div>`;
        }).join("") + `</div>`;

      host.querySelectorAll("[data-bank]").forEach(btn => {
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          try {
            const { error } = await sb.rpc("admin_set_bank_paid", { p_scope: btn.dataset.bank, p_paid: btn.dataset.paid === "1" });
            if (error) throw error;
            toast("اتحدّث");
            await loadBanks();
          } catch (e) { btn.disabled = false; toast(describe(e), "error"); }
        });
      });
    } catch (e) { host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`; }
  }

  async function loadGrants() {
    const host = $(`${p}-grants`);
    try {
      const { data, error } = await sb.rpc("admin_list_grants", { p_search: null });
      if (error) throw error;
      const rows = data || [];
      if (!rows.length) { host.innerHTML = '<div class="notice">مفيش حسابات مفتوحة لحد الآن.</div>'; return; }
      host.innerHTML = rows.map(r => {
        const active = r.ends_at && new Date(r.ends_at) > new Date();
        return `<article class="st-card">
          <div class="st-top">
            <div>
              <div class="st-name">${esc(r.user_name || "من غير اسم")}</div>
              <div class="st-mail" dir="ltr">${esc(r.user_email || "—")}</div>
            </div>
            <span class="st-badge ${active ? "ok" : "bad"}">${active ? "مفتوح" : "منتهي"}</span>
          </div>
          <div class="st-meta">
            <span class="st-chip">${esc(bankLabel(r.scope))}</span>
            <span class="st-chip">${r.source === "manual" ? "فتح يدوي" : "بكود"}</span>
            <span class="st-chip">لحد ${fmtDate(r.ends_at)}</span>
          </div>
        </article>`;
      }).join("");
    } catch (e) { host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`; }
  }

  async function load() {
    await Promise.all([loadCodes(), loadBanks(), loadGrants()]);
  }

  $(`${p}-gen`).addEventListener("click", async () => {
    const btn = $(`${p}-gen`);
    const count = Number($(`${p}-count`).value || 1);
    const days = Number($(`${p}-days`).value || 30);
    const scope = $(`${p}-scope`).value;
    const noteVal = ($(`${p}-note`).value || "").trim();
    btn.disabled = true;
    note(`${p}-msg`, "بنولّد…");
    try {
      const { data, error } = await sb.rpc("admin_generate_codes", { p_count: count, p_scope: scope, p_note: noteVal || null, p_days: days });
      if (error) throw error;
      const codes = data || [];
      const out = $(`${p}-out`);
      out.value = codes.join("\n");
      out.style.display = "block";
      $(`${p}-copy`).style.display = "inline-flex";
      note(`${p}-msg`, `اتولّد ${num(codes.length)} كود لـ«${bankLabel(scope)}» لمدة ${num(days)} يوم.`, "success");
      toast("اتولّدت الأكواد");
      logAction("توليد أكواد", bankLabel(scope), `${codes.length} كود`);
      await loadCodes();
    } catch (e) { note(`${p}-msg`, describe(e), "error"); }
    btn.disabled = false;
  });

  $(`${p}-copy`).addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($(`${p}-out`).value);
      toast("اتنسخت");
    } catch (e) { $(`${p}-out`).select(); }
  });

  $(`${p}-grant`).addEventListener("click", async () => {
    const btn = $(`${p}-grant`);
    const email = ($(`${p}-m-email`).value || "").trim();
    const scope = $(`${p}-m-scope`).value;
    const days = Number($(`${p}-m-days`).value || 30);
    if (!email) { note(`${p}-gmsg`, "اكتب إيميل الطالب.", "error"); return; }
    btn.disabled = true;
    note(`${p}-gmsg`, "بنفتح…");
    try {
      const { data, error } = await sb.rpc("admin_grant_access", { p_email: email, p_scope: scope, p_days: days });
      if (error) throw error;
      if (data && data.ok === false) throw new Error(data.error || "failed");
      note(`${p}-gmsg`, `اتفتح لـ${email} — ${bankLabel(scope)} لحد ${fmtDate(data && data.ends_at)}.`, "success");
      toast("اتفتح الحساب");
      logAction("فتح يدوي", email, bankLabel(scope));
      $(`${p}-m-email`).value = "";
      await loadGrants();
    } catch (e) {
      const m = String((e && e.message) || "");
      if (/user_not_found/.test(m)) note(`${p}-gmsg`, "مفيش حساب بالإيميل ده.", "error");
      else note(`${p}-gmsg`, describe(e), "error");
    }
    btn.disabled = false;
  });

  $(`${p}-refresh`).addEventListener("click", loadCodes);
  $(`${p}-cdel`).addEventListener("click", async function () {
    const btn = this;
    btn.disabled = true;
    try {
      // نعدّ الملغي والمنتهي من نفس الليستة اللي اللوحة بتقراها
      const { data, error } = await sb.rpc("admin_list_codes", { p_search: null });
      if (error) throw error;
      const all = Array.isArray(data) ? data : [];
      const dead = all.filter(r => !r.used_by_email && (r.revoked || (r.expires_at && new Date(r.expires_at) < new Date())));
      if (!dead.length) { toast("مفيش أكواد ملغية أو منتهية تتحذف.", "error"); return; }
      if (!confirm("هتمسح " + dead.length + " كود ملغي/منتهي. الأكواد الشغالة والمستخدمة مش هتتمسح. متأكد؟")) return;
      const { data: n, error: e2 } = await sb.rpc("admin_delete_dead_codes");
      if (e2) throw e2;
      toast("اتمسح " + num(Number(n) || dead.length) + " كود");
      await loadCodes();
    } catch (e) {
      const m = String((e && e.message) || "");
      toast(/could not find the function|schema cache/i.test(m) ? "محتاج تفعيل دالة حذف الأكواد في سوبابيز الأول." : describe(e), "error");
    } finally { btn.disabled = false; }
  });
  $(`${p}-brefresh`).addEventListener("click", loadBanks);
  $(`${p}-grefresh`).addEventListener("click", loadGrants);

  load();
  return { load: loadCodes };
}


/* =================  بيع كود  =================
   شاشة بيع كود لطالب (كاش/فودافون/إنستاباي): تولّد كود وبتسجّل البيع في
   code_sales، والسجل ده هو اللي بيغذي «مين دفع» والدخل الشهري. */
const SALE_METHODS = [
  ["cash", "كاش"],
  ["vodafone", "فودافون كاش"],
  ["instapay", "إنستاباي"]
];
const SALE_METHOD_AR = { cash: "كاش", vodafone: "فودافون كاش", instapay: "إنستاباي" };

function mountSellCode(container) {
  const p = "sl";
  const scopeOptions = BANKS.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
  const methodOptions = SALE_METHODS.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");

  container.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">بيع كود</h2>
          <div class="smallmuted">بيولّد كود اشتراك ويسجّل البيع في سجل المبيعات — والسجل ده هو اللي بيظهر في «مين دفع» والدخل الشهري.</div></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:12px">
        <label class="smallmuted">البنك أو الباقة<select id="${p}-scope">${scopeOptions}</select></label>
        <label class="smallmuted">السعر (جنيه)<input id="${p}-price" type="number" min="0" step="5" value="60"></label>
        <label class="smallmuted">المدة (يوم)<input id="${p}-days" type="number" min="1" max="3650" value="30"></label>
        <label class="smallmuted">اسم الطالب (اختياري)<input id="${p}-name" type="text" placeholder="مثال: أحمد محمد"></label>
        <label class="smallmuted">رقم الطالب (اختياري)<input id="${p}-phone" type="tel" dir="ltr" placeholder="01xxxxxxxxx"></label>
        <label class="smallmuted">طريقة الدفع<select id="${p}-method">${methodOptions}</select></label>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <button class="btn primary" id="${p}-sell" type="button">بيع وطلّع الكود</button>
        <span class="smallmuted" id="${p}-hint"></span>
      </div>
      <div id="${p}-msg" style="margin-top:10px"></div>
      <div id="${p}-result" style="display:none;margin-top:12px;border:1px solid var(--line);border-radius:12px;padding:14px">
        <div class="smallmuted">الكود اللي اتولد</div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px">
          <strong id="${p}-code" dir="ltr" style="font-family:monospace;font-size:22px;letter-spacing:2px"></strong>
          <button class="btn secondary" id="${p}-copy" type="button">نسخ الكود</button>
        </div>
        <div class="smallmuted" id="${p}-summary" style="margin-top:8px"></div>
      </div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">سجل المبيعات</h2>
          <div class="smallmuted">كل كود اتباع من الشاشة دي، بالسعر وطريقة الدفع.</div></div>
        <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:12px">
        <article class="stat-card"><span>مبيعات النهاردة</span><strong id="${p}-cToday">—</strong><small>جنيه</small></article>
        <article class="stat-card"><span>مبيعات الشهر</span><strong id="${p}-cMonth">—</strong><small>جنيه</small></article>
        <article class="stat-card"><span>عدد الأكواد المبيعة</span><strong id="${p}-cCount">—</strong><small>من الشاشة دي</small></article>
      </div>
      <div id="${p}-list" style="overflow-x:auto"><div class="smallmuted">بتحميل…</div></div>
    </section>`;

  let prices = {};

  async function loadPrices() {
    try {
      const { data, error } = await sb.rpc("admin_list_bank_prices");
      if (error) throw error;
      prices = {};
      (data || []).forEach(r => { prices[r.scope] = { price: Number(r.price_egp == null ? 60 : r.price_egp), days: Number(r.duration_days == null ? 30 : r.duration_days) }; });
    } catch (e) { prices = {}; }
    try {
      const { data } = await sb.rpc("get_bank_payment_info", { p_scope: "question-bank" });
      const d = data || {};
      prices["*"] = { price: Number(d.bundle_price == null ? 200 : d.bundle_price), days: Number(d.bundle_days == null ? 30 : d.bundle_days) };
    } catch (e) { prices["*"] = { price: 200, days: 30 }; }
    fillFromScope();
  }

  function fillFromScope() {
    const scope = $(`${p}-scope`).value;
    const row = prices[scope] || { price: 60, days: 30 };
    $(`${p}-price`).value = row.price;
    $(`${p}-days`).value = row.days;
    $(`${p}-hint`).textContent = scope === "*"
      ? "باقة كل المواد — السعر الافتراضي من إعدادات الباقة، وتقدر تعدّله."
      : "السعر والمدة الافتراضية من إعدادات البنك، وتقدر تعدّلهم قبل البيع.";
  }

  async function loadSales() {
    const host = $(`${p}-list`);
    try {
      const { data, error } = await sb.rpc("admin_list_sales", { p_limit: 300 });
      if (error) throw error;
      const rows = data || [];
      const now = new Date();
      const monthKey = cairoMonthKey(now.toISOString());
      const todayKey = cairoMonthKey(now.toISOString()) + "-" + String(now.getDate()).padStart(2, "0");
      let today = 0, month = 0;
      rows.forEach(r => {
        const amt = Number(r.price_egp || 0);
        if (cairoMonthKey(r.sold_at) === monthKey) month += amt;
        const d = new Date(r.sold_at);
        if (cairoMonthKey(r.sold_at) === monthKey && d.getDate() === now.getDate()) today += amt;
      });
      $(`${p}-cToday`).textContent = moneyEgp(today);
      $(`${p}-cMonth`).textContent = moneyEgp(month);
      $(`${p}-cCount`).textContent = num(rows.length);
      if (!rows.length) { host.innerHTML = '<div class="notice">مفيش مبيعات لسه. أول بيع هيظهر هنا.</div>'; return; }
      host.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:13.5px">
        <thead><tr style="text-align:right">
          <th style="padding:8px;border-bottom:1px solid var(--line)">الكود</th>
          <th style="padding:8px;border-bottom:1px solid var(--line)">المادة</th>
          <th style="padding:8px;border-bottom:1px solid var(--line)">السعر</th>
          <th style="padding:8px;border-bottom:1px solid var(--line)">الدفع</th>
          <th style="padding:8px;border-bottom:1px solid var(--line)">الطالب</th>
          <th style="padding:8px;border-bottom:1px solid var(--line)">التاريخ</th>
        </tr></thead>
        <tbody>${rows.map(r => `<tr>
          <td style="padding:8px;border-bottom:1px solid var(--line)" dir="ltr"><code>${esc(r.code)}</code></td>
          <td style="padding:8px;border-bottom:1px solid var(--line)">${esc(bankLabel(r.scope))}<div class="smallmuted">${num(r.days)} يوم</div></td>
          <td style="padding:8px;border-bottom:1px solid var(--line)">${esc(moneyEgp(r.price_egp))}</td>
          <td style="padding:8px;border-bottom:1px solid var(--line)">${esc(SALE_METHOD_AR[r.method] || r.method || "")}</td>
          <td style="padding:8px;border-bottom:1px solid var(--line)">${esc(r.buyer_name || "—")}${r.buyer_phone ? `<div class="smallmuted" dir="ltr">${esc(r.buyer_phone)}</div>` : ""}</td>
          <td style="padding:8px;border-bottom:1px solid var(--line)">${esc(fmtDay(r.sold_at))}</td>
        </tr>`).join("")}</tbody></table>`;
    } catch (e) { host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`; }
  }

  async function load() { await Promise.all([loadPrices(), loadSales()]); }

  $(`${p}-scope`).addEventListener("change", fillFromScope);
  $(`${p}-refresh`).addEventListener("click", loadSales);

  $(`${p}-sell`).addEventListener("click", async () => {
    const btn = $(`${p}-sell`);
    const scope = $(`${p}-scope`).value;
    const price = Number($(`${p}-price`).value || 0);
    const days = Number($(`${p}-days`).value || 30);
    const name = ($(`${p}-name`).value || "").trim();
    const phone = ($(`${p}-phone`).value || "").trim();
    const method = $(`${p}-method`).value;
    if (!(price >= 0)) { note(`${p}-msg`, "اكتب سعر صحيح.", "error"); return; }
    if (!(days >= 1)) { note(`${p}-msg`, "اكتب مدة صحيحة بالأيام.", "error"); return; }
    if (!confirm(`تأكيد البيع: ${bankLabel(scope)} — ${price} جنيه — ${SALE_METHOD_AR[method] || method}${name ? " — " + name : ""}`)) return;
    btn.disabled = true;
    note(`${p}-msg`, "بنولّد الكود…");
    try {
      const { data, error } = await sb.rpc("admin_sell_code", {
        p_scope: scope, p_days: days, p_price: price,
        p_name: name || null, p_phone: phone || null, p_method: method
      });
      if (error) throw error;
      const code = String(data || "");
      $(`${p}-code`).textContent = code;
      $(`${p}-summary`).textContent = `${bankLabel(scope)} · ${num(days)} يوم · ${moneyEgp(price)} · ${SALE_METHOD_AR[method] || method}${name ? " · " + name : ""}`;
      $(`${p}-result`).style.display = "block";
      note(`${p}-msg`, "اتسجل البيع واتولد الكود. الكود ده بيتفتح على حساب واحد أول استخدام.", "success");
      toast("اتسجل البيع");
      logAction("بيع كود", bankLabel(scope), `${code} — ${price} جنيه — ${SALE_METHOD_AR[method] || method}`);
      $(`${p}-name`).value = ""; $(`${p}-phone`).value = "";
      await loadSales();
    } catch (e) { note(`${p}-msg`, describe(e), "error"); }
    btn.disabled = false;
  });

  $(`${p}-copy`).addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($(`${p}-code`).textContent); toast("اتنسخ"); }
    catch (e) { toast("انسخه بإيدك", "error"); }
  });

  load();
  return { load: load };
}

function mountCodeFind(container) {
  const p = "cf";
  container.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">البحث عن كود</h2><div class="smallmuted">الصق كود الاشتراك وهتلاقي كل تفاصيله: حالته، البنك اللي بيفتحه، ومين استخدمه.</div></div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <input id="${p}-q" type="search" placeholder="الصق الكود هنا" style="max-width:260px;flex:1 1 220px">
        <button class="btn" id="${p}-go" type="button">ابحث</button>
      </div>
      <div id="${p}-out"><div class="smallmuted">اكتب أو الصق الكود فوق.</div></div>
    </section>`;

  function fmtDate(v) {
    if (!v) return "—";
    try { return new Date(v).toLocaleDateString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit" }); }
    catch (e) { return "—"; }
  }

  async function lookup() {
    const host = $(`${p}-out`);
    const input = $(`${p}-q`);
    if (!host || !input) return;
    const q = String(input.value || "").trim().toUpperCase();
    if (!q) { host.innerHTML = '<div class="smallmuted">اكتب أو الصق الكود فوق.</div>'; return; }
    if (q.length < 6) { host.innerHTML = '<div class="smallmuted">كمّل الكود…</div>'; return; }
    host.innerHTML = '<div class="smallmuted">بيدوّر…</div>';
    try {
      const { data, error } = await sb.rpc("admin_list_codes", { p_search: q });
      if (error) throw error;
      const rows = Array.isArray(data) ? data : [];
      const hit = rows.find(r => String(r.code || "").toUpperCase() === q);
      if (!hit) { host.innerHTML = '<div class="notice error">الكود ده مش موجود. راجع الكود وجرب تاني.</div>'; return; }

      const expired = hit.expires_at && new Date(hit.expires_at) < new Date();
      const live = !hit.revoked && !hit.used_by_email && !expired;
      const state = hit.used_by_email ? { t: "مستخدم", c: "ok" } : hit.revoked ? { t: "ملغي", c: "bad" } : live ? { t: "شغال", c: "ok" } : { t: "منتهي", c: "bad" };

      let student = null;
      if (hit.used_by_email) {
        try {
          const { data: sts } = await sb.rpc("admin_list_students", { search_term: hit.used_by_email });
          const list = Array.isArray(sts) ? sts : [];
          const want = String(hit.used_by_email).toLowerCase();
          student = list.find(s => String(s.email || "").toLowerCase() === want) || list[0] || null;
        } catch (e) { student = null; }
      }

      const usedBlock = hit.used_by_email ? `
        <div class="st-foot" style="border-top:1px solid rgba(212,175,55,.25);padding-top:10px;margin-top:4px">
          <div class="smallmuted" style="margin-bottom:6px">استخدمه</div>
          <div class="st-name" style="font-size:15px">${esc((student && student.full_name) || hit.used_by_name || "من غير اسم")}</div>
          <div class="st-mail" dir="ltr">${esc(hit.used_by_email)}</div>
          <div class="st-meta">
            ${student && student.phone ? `<span class="st-chip" dir="ltr">${esc(student.phone)}</span>` : ""}
            <span class="st-chip">اتستخدم ${fmtDate(hit.used_at)}</span>
            ${student ? `<span class="st-badge ${student.status === "banned" ? "bad" : "ok"}">${student.status === "banned" ? "موقوف" : "مفعّل"}</span>` : ""}
          </div>
        </div>` : "";

      host.innerHTML = `<article class="st-card">
        <div class="st-top">
          <div>
            <div class="st-name" dir="ltr" style="font-family:monospace;letter-spacing:2px;font-size:18px">${esc(hit.code)}</div>
            <div class="st-mail">${esc(bankLabel(hit.scope))}${hit.note ? " · " + esc(hit.note) : ""}</div>
          </div>
          <span class="st-badge ${state.c}">${state.t}</span>
        </div>
        <div class="st-meta">
          <span class="st-chip">اتعمل ${fmtDate(hit.created_at)}</span>
          <span class="st-chip">مدة الاشتراك ${num(hit.grant_days)} يوم</span>
          <span class="st-chip">${hit.expires_at ? "صلاحيته لحد " + fmtDate(hit.expires_at) : "مفتوح للاستخدام"}</span>
        </div>
        ${usedBlock}
      </article>`;
    } catch (e) {
      host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`;
    }
  }

  const input = $(`${p}-q`);
  if (input) {
    let t;
    input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(lookup, 350); });
    input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); clearTimeout(t); lookup(); } });
  }
  const go = $(`${p}-go`);
  if (go) go.addEventListener("click", lookup);

  return { load: lookup };
}

function mountPayments(container) {
  const p = "pm";
  const statusOptions = [["", "الكل"], ["new", "جديد"], ["approved", "مقبول"], ["rejected", "مرفوض"]];

  container.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">طلبات الدفع</h2><div class="smallmuted">كل طالب حوّل ورفع صورة التحويل. «تأكيد» بيفتح البنك على حسابه على طول.</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <select id="${p}-filter" style="max-width:150px">
            ${statusOptions.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}
          </select>
          <button class="btn secondary" id="${p}-refresh" type="button">تحديث</button>
        </div>
      </div>
      <div id="${p}-list"><div class="smallmuted">بتحميل…</div></div>
    </section>

    <section class="card">
      <h2 style="margin:0 0 4px">أرقام التحويل</h2>
      <div class="smallmuted" style="margin-bottom:12px">الأرقام اللي بتظهر للطالب في صفحة الدفع.</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:12px">
        <label class="smallmuted">فودافون كاش<input id="${p}-vodafone" type="text" dir="ltr" placeholder="010xxxxxxxx"></label>
        <label class="smallmuted">إنستاباي<input id="${p}-instapay" type="text" dir="ltr" placeholder="name@instapay"></label>
        <label class="smallmuted">سطر توضيحي للطالب<input id="${p}-pnote" type="text" placeholder="مثال: بعد التحويل ابعت الطلب هنا"></label>
        <label class="smallmuted">سعر الباقة الكاملة (جنيه)<input id="${p}-bundle-price" type="number" min="0" step="10" value="200"></label>
        <label class="smallmuted">مدة الباقة (يوم)<input id="${p}-bundle-days" type="number" min="1" max="3650" value="30"></label>
      </div>
      <button class="btn" id="${p}-save-nums" type="button">حفظ الأرقام والأسعار</button>
      <div id="${p}-nums-msg" style="margin-top:10px"></div>
    </section>

    <section class="card">
      <div class="toolbar">
        <div><h2 style="margin:0">سعر كل بنك</h2><div class="smallmuted">السعر بالجنيه ومدة الفتح بالأيام. المدة الافتراضية ٣٠ يوم (شهر)، والباقة الكاملة ٢٠٠ جنيه.</div></div>
        <button class="btn secondary" id="${p}-prefresh" type="button">تحديث</button>
      </div>
      <div id="${p}-prices"><div class="smallmuted">بتحميل…</div></div>
    </section>`;

  function fmtDT(v) {
    if (!v) return "—";
    try {
      return new Date(v).toLocaleString("ar-EG", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch (e) { return "—"; }
  }
  function statusBadge(st) {
    if (st === "approved") return { text: "مقبول", cls: "ok" };
    if (st === "rejected") return { text: "مرفوض", cls: "bad" };
    return { text: "جديد", cls: "" };
  }

  async function loadRequests() {
    const host = $(`${p}-list`);
    host.innerHTML = '<div class="smallmuted">بتحميل…</div>';
    try {
      const st = ($(`${p}-filter`) || {}).value || "";
      const { data, error } = await sb.rpc("admin_list_payment_requests", { p_status: st || null });
      if (error) throw error;
      const rows = data || [];
      if (!rows.length) { host.innerHTML = '<div class="notice">مفيش طلبات في القسم ده.</div>'; return; }
      host.innerHTML = rows.map(r => {
        const badge = statusBadge(r.status);
        return `<article class="st-card">
          <div class="st-top">
            <div>
              <div class="st-name">${esc(r.name || "من غير اسم")}</div>
              <div class="st-mail" dir="ltr">${esc(r.email || "—")}</div>
            </div>
            <span class="st-badge ${badge.cls}">${badge.text}</span>
          </div>
          <div class="st-meta">
            <span class="st-chip">${esc(bankLabel(r.scope))}</span>
            <span class="st-chip">${num(r.price_egp)} جنيه</span>
            <span class="st-chip" dir="ltr">حوّل من: ${esc(r.sender_number)}</span>
            <span class="st-chip">${fmtDT(r.created_at)}</span>
          </div>
          ${r.note ? `<div class="smallmuted" style="margin:6px 0">سبب الرفض: ${esc(r.note)}</div>` : ""}
          <div class="st-foot" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${r.proof_path ? `<button class="st-btn" data-proof="${esc(r.proof_path)}" type="button">عرض صورة التحويل</button>` : '<span class="smallmuted">مفيش صورة</span>'}
            ${r.status !== "approved" ? `<button class="st-btn ok" data-approve="${r.id}" type="button">تأكيد وفتح البنك</button>` : ""}
            ${r.status !== "rejected" ? `<button class="st-btn danger" data-reject="${r.id}" type="button">رفض</button>` : ""}
          </div>
        </article>`;
      }).join("");

      host.querySelectorAll("[data-approve]").forEach(btn => {
        btn.addEventListener("click", async () => {
          if (!confirm("تأكيد الدفع وفتح البنك للطالب؟")) return;
          btn.disabled = true;
          try {
            const { data, error } = await sb.rpc("admin_approve_payment", { p_id: Number(btn.dataset.approve) });
            if (error) throw error;
            if (data && data.ok === false) throw new Error(data.error || "failed");
            toast("اتفتح البنك للطالب");
            logAction("تأكيد دفع", "", "طلب #" + btn.dataset.approve);
            await loadRequests();
          } catch (e) { btn.disabled = false; toast(describe(e), "error"); }
        });
      });

      host.querySelectorAll("[data-reject]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const reason = prompt("سبب الرفض (هيظهر للطالب):", "");
          if (reason === null) return;
          btn.disabled = true;
          try {
            const { data, error } = await sb.rpc("admin_reject_payment", { p_id: Number(btn.dataset.reject), p_reason: reason || null });
            if (error) throw error;
            if (data && data.ok === false) throw new Error(data.error || "failed");
            toast("اترفض الطلب");
            logAction("رفض دفع", "", "طلب #" + btn.dataset.reject);
            await loadRequests();
          } catch (e) { btn.disabled = false; toast(describe(e), "error"); }
        });
      });

      host.querySelectorAll("[data-proof]").forEach(btn => {
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          try {
            const { data, error } = await sb.storage.from("payment-proofs").createSignedUrl(btn.dataset.proof, 600);
            if (error) throw error;
            if (!data || !data.signedUrl) throw new Error("مفيش لينك");
            window.open(data.signedUrl, "_blank", "noopener");
          } catch (e) { toast("مش قادر أفتح الصورة: " + describe(e), "error"); }
          btn.disabled = false;
        });
      });
    } catch (e) { host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`; }
  }

  async function loadNumbers() {
    try {
      const { data, error } = await sb.rpc("get_bank_payment_info", { p_scope: "question-bank" });
      if (error) throw error;
      const d = data || {};
      $(`${p}-vodafone`).value = d.vodafone || "";
      $(`${p}-instapay`).value = d.instapay || "";
      $(`${p}-pnote`).value = d.note || "";
      $(`${p}-bundle-price`).value = d.bundle_price == null ? 200 : d.bundle_price;
      $(`${p}-bundle-days`).value = d.bundle_days == null ? 30 : d.bundle_days;
    } catch (e) { note(`${p}-nums-msg`, describe(e), "error"); }
  }

  async function loadPrices() {
    const host = $(`${p}-prices`);
    try {
      const { data, error } = await sb.rpc("admin_list_bank_prices");
      if (error) throw error;
      const map = {};
      (data || []).forEach(r => { map[r.scope] = r; });
      host.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px">` +
        BANKS.filter(b => b[0] !== "*").map(([scope, label]) => {
          const row = map[scope] || {};
          return `<div style="border:1px solid var(--line);border-radius:10px;padding:10px">
            <div style="margin-bottom:6px">${esc(label)}</div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              <input type="number" min="0" step="10" value="${Number(row.price_egp == null ? 60 : row.price_egp)}" data-price="${esc(scope)}" style="width:80px" title="السعر بالجنيه">
              <span class="smallmuted">جنيه</span>
              <input type="number" min="1" max="3650" value="${Number(row.duration_days == null ? 30 : row.duration_days)}" data-days="${esc(scope)}" style="width:80px" title="المدة بالأيام">
              <span class="smallmuted">يوم</span>
              <button class="st-btn" data-saveprice="${esc(scope)}" type="button">حفظ</button>
            </div>
          </div>`;
        }).join("") + `</div>`;

      host.querySelectorAll("[data-saveprice]").forEach(btn => {
        btn.addEventListener("click", async () => {
          const scope = btn.dataset.saveprice;
          const price = Number(host.querySelector(`[data-price="${scope}"]`).value || 0);
          const days = Number(host.querySelector(`[data-days="${scope}"]`).value || 30);
          btn.disabled = true;
          try {
            const { error } = await sb.rpc("admin_set_bank_price", { p_scope: scope, p_price: price, p_days: days });
            if (error) throw error;
            toast("اتحفظ السعر");
            logAction("تعديل سعر", bankLabel(scope), price + " جنيه / " + days + " يوم");
          } catch (e) { toast(describe(e), "error"); }
          btn.disabled = false;
        });
      });
    } catch (e) { host.innerHTML = `<div class="notice error">${esc(describe(e))}</div>`; }
  }

  $(`${p}-save-nums`).addEventListener("click", async () => {
    const btn = $(`${p}-save-nums`);
    btn.disabled = true;
    note(`${p}-nums-msg`, "بنحفظ…");
    try {
      const { error } = await sb.rpc("admin_set_payment_numbers", {
        p_vodafone: $(`${p}-vodafone`).value.trim() || null,
        p_instapay: $(`${p}-instapay`).value.trim() || null,
        p_note: $(`${p}-pnote`).value.trim() || null
      });
      if (error) throw error;
      const bp = Number($(`${p}-bundle-price`).value || 200);
      const bd = Number($(`${p}-bundle-days`).value || 30);
      const bres = await sb.rpc("admin_set_bundle_price", { p_price: bp, p_days: bd });
      if (bres.error) throw bres.error;
      note(`${p}-nums-msg`, "اتحفظت الأرقام والأسعار.", "success");
      toast("اتحفظت أرقام التحويل");
      logAction("تعديل أرقام الدفع", "", "");
    } catch (e) { note(`${p}-nums-msg`, describe(e), "error"); }
    btn.disabled = false;
  });

  $(`${p}-refresh`).addEventListener("click", loadRequests);
  $(`${p}-filter`).addEventListener("change", loadRequests);
  $(`${p}-prefresh`).addEventListener("click", loadPrices);

  loadRequests(); loadNumbers(); loadPrices();
  return { load: loadRequests };
}

let siteFallbackTried = false;

async function currentSession() {
  /* بنجيب الجلسة من supabase-js، ولو مش موجودة بنستخدم جلسة الموقع نفسها */
  try {
    const r = await sb.auth.getSession();
    const s = r && r.data && r.data.session;
    if (s && s.user) return s;
  } catch (e) { /* بنكمل بالبديل */ }
  /* البديل بيتجرّب مرة واحدة بس في تحميل الصفحة. لو جلسة الموقع مش حساب أدمن،
     admin.html بيعملها خروج، ومن غير الشرط ده كنا بنعيد نفس المحاولة كل مرة
     (دخول → خروج → ريفريش) في لوب مالوش نهاية. */
  if (siteFallbackTried) return null;
  siteFallbackTried = true;
  try {
    const raw = localStorage.getItem("mzk.auth.v1");
    const site = raw ? JSON.parse(raw) : null;
    if (site && site.access_token) {
      const r2 = await sb.auth.setSession({ access_token: site.access_token, refresh_token: site.refresh_token || "" });
      const s2 = r2 && r2.data && r2.data.session;
      if (s2 && s2.user) return s2;
    }
  } catch (e) { /* مفيش جلسة */ }
  return null;
}

async function boot() {
  try {
    const session = await currentSession();
    if (!session || !session.user) {
      if (!booted) setTimeout(function () { if (!booted) boot(); }, 1500);
      return;
    }
    const { data, error } = await sb.from("admin_users").select("user_id").eq("user_id", session.user.id).maybeSingle();
    if (error || !data) return;
    state.user = session.user;
    if (booted) return;
    booted = true;
    state.ready = true;
    const targets = [
      ["section-content", function (el) {
        if (typeof window.mountContentTab === "function") return window.mountContentTab(el, { sb: sb, toast: toast });
        return mountContent(el);
      }],
      ["section-teachers", mountTeachers],
      ["section-banks", function (el) {
        if (typeof window.mountBanks === "function") return window.mountBanks(el, { sb: sb, toast: toast });
        return null;
      }],
      ["section-settings", function (el) { const api = mountSettings(el); mountPush(el); return api; }],
      ["section-security", mountSecurity],
      ["section-users", mountUsers],
      ["section-codes", mountCodes],
      ["section-sell", mountSellCode],
      ["section-codefind", mountCodeFind],
      ["section-payments", mountPayments],
      ["section-paid", mountPaid],
      ["section-revenue", mountRevenue],
      ["section-offers", mountOffers]
    ];
    const loaders = {};
    targets.forEach(([id, fn]) => {
      const el = $(id);
      if (!el) return;
      try {
        const api = fn(el);
        if (api && typeof api.load === "function") loaders[id] = api.load;
      } catch (e) { el.innerHTML = `<div class="notice error">تعذر بناء القسم: ${esc(e.message || e)}</div>`; }
    });
    /* كل قسم بيحدّث بياناته أول ما يتفتح (وبيصلّح أي تحميل اتعلّق وقت فتح الصفحة) */
    Object.keys(loaders).forEach(function (id) {
      const el = $(id);
      if (!el) return;
      let last = 0;
      new MutationObserver(function () {
        if (el.classList.contains("hidden")) return;
        const now = Date.now();
        if (now - last < 2000) return;
        last = now;
        try { loaders[id](); } catch (e) {}
      }).observe(el, { attributes: true, attributeFilter: ["class"] });
    });
    setTimeout(function () {
      Object.keys(loaders).forEach(function (id) {
        const el = $(id);
        if (el && /جارٍ التحميل/.test(el.textContent)) { try { loaders[id](); } catch (e) {} }
      });
    }, 9000);
    enhanceOverview();
  } catch (e) {
    try { console.error("admin boot failed:", e); } catch (err) {}
    const host = document.getElementById("section-overview");
    if (host && !document.getElementById("bootError")) {
      const box = document.createElement("div");
      box.id = "bootError";
      box.className = "notice error";
      box.textContent = "حصلت مشكلة في تحميل الأقسام: " + ((e && (e.message || e)) || "خطأ غير معروف");
      host.insertBefore(box, host.firstChild);
    }
  }
}

boot();
/* لو الصفحة اتفتحت قبل ما الجلسة تجهز (زي الموبايل)، بنحاول تاني */
setTimeout(function () { if (!booted) boot(); }, 2500);
setTimeout(function () { if (!booted) boot(); }, 6000);
document.addEventListener("visibilitychange", function () { if (!document.hidden && !booted) boot(); });
sb.auth.onAuthStateChange(ev => {
  if (ev === "SIGNED_IN" || ev === "TOKEN_REFRESHED") setTimeout(boot, 0);
  /* الريفريش بعد الخروج مقصود بس لو اللوحة كانت مفتوحة بحساب أدمن فعلاً.
     أي خروج تلقائي (جلسة موقع مش أدمن، أو جلسة قديمة باظت) مش المفروض يعمل
     ريفريش، وإلا الصفحة بتفضل تعيد تحميل نفسها لمالانهاية. */
  if (ev === "SIGNED_OUT" && state.user) setTimeout(() => location.reload(), 50);
});
