/* ==========================================================
   بنوك الأسئلة — تقدم الطالب ومراجعة الأخطاء
   ١) شريط إنجاز: كام سؤال خلّص من كام في البنك
   ٢) الأسئلة اللي جاوبها غلط تتجمع في مكان واحد يراجعها

   التخزين:
   - الطالب المسجّل دخول: Supabase (جدول bank_progress) مربوط بـ uid
     + نسخة محلية على الجهاز عشان الصفحة تفتح بسرعة وتشتغل أوفلاين
   - الزائر غير المسجّل: محلي على الجهاز بس
   الملف ده مش بيغيّر نص أي سؤال ولا اختياراته — بيقرا الكروت
   اللي bank-interactive.js رسمها ويزوّد عليها شريط وقائمة مراجعة.
   ========================================================== */
(function () {
  "use strict";
  if (window.__MZK_BANK_PROGRESS__) return;
  window.__MZK_BANK_PROGRESS__ = true;

  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var AUTH_STORE = "mzk.auth.v1";
  var TABLE = "bank_progress";
  var STORE = "mzk.bankprog.v1:";

  var scope = (location.pathname.split("/").pop() || "").replace(/\.html?$/i, "") || "bank";
  var storeKey = STORE + scope;

  var state = {};        /* qkey -> 1 (اتحلّ صح) | 0 (غلط) */
  var picks = {};        /* qkey -> رقم الاختيار اللي الطالب اختاره */
  var info = {};         /* qkey -> {card, num, text, opts, ans} */
  var dirty = {};        /* qkeys مستنية تترفع للسيرفر */
  var uid = "";
  var total = 0;
  var solvedCount = 0;
  var wrongKeys = [];
  var mistOpen = false;
  var panel = null;
  var mistBox = null;
  var syncing = false;
  var pushTimer = null;
  var rendering = false;

  /* ---------------- لغة الصفحة ---------------- */
  function lang() {
    try { return localStorage.getItem("site.lang") === "en" ? "en" : "ar"; } catch (e) { return "ar"; }
  }
  function T(ar, en) { return lang() === "en" ? en : ar; }
  function arNum(n) {
    var s = String(n);
    return lang() === "en" ? s : s.replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); });
  }

  /* ---------------- أدوات ---------------- */
  function hash(str) {
    var h = 5381, i;
    for (i = 0; i < str.length; i += 1) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function readSession() {
    try {
      var raw = localStorage.getItem(AUTH_STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return (s && s.access_token) ? s : null;
    } catch (e) { return null; }
  }
  function readLocal() {
    try {
      var raw = localStorage.getItem(storeKey);
      if (!raw) return null;
      var d = JSON.parse(raw);
      return (d && d.q) ? d : null;
    } catch (e) { return null; }
  }
  function writeLocal() {
    try {
      localStorage.setItem(storeKey, JSON.stringify({ v: 1, uid: uid, q: state, p: picks, t: Date.now() }));
    } catch (e) {}
  }

  /* ---------------- تجهيز الكروت ---------------- */
  function headingBefore(box, fallback) {
    var el = box;
    for (var up = 0; up < 5 && el; up += 1) {
      var sib = el.previousElementSibling;
      while (sib) {
        if (/^H[1-6]$/.test(sib.tagName)) return (sib.textContent || "").trim();
        var inner = sib.querySelector ? sib.querySelector("h2,h3") : null;
        if (inner) return (inner.textContent || "").trim();
        sib = sib.previousElementSibling;
      }
      el = el.parentElement;
    }
    return fallback || "";
  }

  function tagCard(card, section, seen) {
    if (card.dataset.bpKey) return;
    var qEl = card.querySelector(".iq-q");
    var tEl = card.querySelector(".iq-q .iq-t");
    var text = ((tEl || qEl || {}).textContent || "").replace(/\s+/g, " ").trim();
    if (!text) return;
    var base = "q" + hash(section + "\u0001" + text);
    var key = base;
    if (seen[base]) { seen[base] += 1; key = base + "-" + seen[base]; } else { seen[base] = 1; }
    card.dataset.bpKey = key;

    var nEl = card.querySelector(".iq-q .iq-n");
    var opts = [];
    [].slice.call(card.querySelectorAll(".iq-opt")).forEach(function (o) {
      var l = o.querySelector(".iq-l");
      var t = o.querySelector(".iq-tx");
      opts.push({ letter: l ? l.textContent.trim() : "", text: t ? t.textContent.trim() : "", ok: o.classList.contains("ok") });
    });
    var ans = card.querySelector(".iq-ans");
    info[key] = {
      card: card,
      num: nEl ? nEl.textContent.trim() : "",
      text: text,
      opts: opts,
      ans: ans ? ans.innerHTML : ""
    };
  }

  function scan() {
    var seen = {};
    [].slice.call(document.querySelectorAll(".bank-items")).forEach(function (box, bi) {
      var section = "";
      [].slice.call(box.children).forEach(function (kid) {
        if (/^H[1-6]$/.test(kid.tagName)) { section = (kid.textContent || "").trim(); return; }
        if (!kid.classList || !kid.classList.contains("iq-card")) return;
        tagCard(kid, section || headingBefore(box, "sec" + bi), seen);
      });
    });
    /* كروت برّه .bank-items (لو ظهرت في بنك تاني) */
    [].slice.call(document.querySelectorAll(".iq-card")).forEach(function (card) {
      if (card.dataset.bpKey) return;
      tagCard(card, headingBefore(card, "misc"), seen);
    });
  }

  /* ---------------- الحساب ---------------- */
  function recount() {
    total = 0;
    solvedCount = 0;
    wrongKeys = [];
    var k;
    for (k in info) {
      if (!Object.prototype.hasOwnProperty.call(info, k)) continue;
      var card = info[k].card;
      if (!card || !document.body.contains(card)) continue;
      if (!card.querySelector(".iq-check")) continue;   /* المقالي مش داخل النسبة */
      total += 1;
      if (state[k] === 1) solvedCount += 1;
      else if (state[k] === 0) wrongKeys.push(k);
    }
    /* بنك بيحسب كل أسئلته (مش أسئلة الاختيار التفاعلية بس) */
    if (window.__MZK_COUNT_ALL_CARDS) {
      var statics = document.querySelectorAll(".qcard");
      var locked = 0;
      for (var si = 0; si < statics.length; si += 1) {
        if (statics[si].hasAttribute("data-locked")) locked += 1;
      }
      total = document.querySelectorAll(".qcard, .iq-card").length;
      solvedCount += locked;
    }
    wrongKeys.sort(function (a, b) {
      var ia = indexOfKey(a), ib = indexOfKey(b);
      return ia - ib;
    });
  }
  function indexOfKey(k) {
    var i = 0, out = 0, key;
    for (key in info) {
      if (!Object.prototype.hasOwnProperty.call(info, key)) continue;
      if (key === k) { out = i; break; }
      i += 1;
    }
    return out;
  }

  /* ---------------- الواجهة ---------------- */
  function injectStyle() {
    if (document.getElementById("bp-style")) return;
    var css = [
      "#mzk-bank-progress{margin:20px 0 10px;border:1px solid var(--border,rgba(231,189,69,.2));background:linear-gradient(160deg,var(--surface,#121722),var(--surface-2,#171f2c));border-radius:18px;padding:16px 18px;box-shadow:var(--shadow,0 18px 45px rgba(0,0,0,.22))}",
      ".bp-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}",
      ".bp-kicker{font-size:13.5px;color:var(--muted,#aab2c0)}",
      ".bp-num{font-size:13.5px;color:var(--text,#f5f5f5)}",
      ".bp-num b{color:var(--gold,#e7bd45);font-size:19px;font-weight:800;margin-inline-end:3px}",
      ".bp-bar{height:10px;border-radius:999px;background:rgba(128,128,128,.2);margin:12px 0 10px;overflow:hidden}",
      ".bp-bar i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#e7bd45,#f5d777);transition:width .4s ease}",
      ".bp-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}",
      ".bp-pct{font-weight:800;color:var(--gold,#e7bd45);font-size:15px}",
      ".bp-btn{border:1px solid var(--border,rgba(231,189,69,.2));background:transparent;color:var(--gold,#e7bd45);font:inherit;font-size:13.5px;font-weight:700;padding:9px 14px;border-radius:12px;cursor:pointer}",
      ".bp-btn:hover{background:rgba(231,189,69,.1)}",
      ".bp-btn.bp-mist-btn{margin-inline-start:auto}",
      ".bp-btn.bp-mist-btn.has{color:#ff8a80;border-color:rgba(255,138,128,.45)}",
      ".bp-btn.bp-mist-btn.none{color:var(--muted,#aab2c0);cursor:default}",
      ".bp-note{margin:10px 0 0;font-size:12px;color:var(--muted,#aab2c0);opacity:.85}",
      "#mzk-bank-mistakes{margin:14px 0 6px}",
      ".bp-mist-h{margin:0 0 10px;font-size:16px;color:var(--gold,#e7bd45);display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
      ".bp-mist-h span{font-size:12.5px;font-weight:400;color:var(--muted,#aab2c0)}",
      ".bp-mist{border:1px solid var(--border,rgba(231,189,69,.2));background:var(--surface,#121722);border-radius:14px;padding:14px 16px;margin-bottom:10px}",
      ".bp-mist-q{font-size:15px;font-weight:700;line-height:1.9}",
      ".bp-mist-q .bp-n{color:var(--gold,#e7bd45);margin-inline-end:6px}",
      ".bp-mist-o{margin-top:8px;font-size:14px;line-height:1.8}",
      ".bp-mist-o div{padding:4px 0;color:var(--muted,#aab2c0)}",
      ".bp-mist-o div.ok{color:#43c98b;font-weight:700}",
      ".bp-mist-o div.bad{color:#e05656;font-weight:700}",
      ".bp-mist-a{margin-top:10px;padding-top:9px;border-top:1px dashed var(--border,rgba(231,189,69,.2));font-size:13.5px;line-height:1.9}",
      ".bp-mist-a p{margin:4px 0}",
      ".bp-go{margin-top:10px;background:none;border:0;padding:0;color:var(--gold,#e7bd45);font:inherit;font-size:13px;font-weight:700;cursor:pointer;text-decoration:underline}",
      ".bp-empty{border:1px dashed var(--border,rgba(231,189,69,.2));border-radius:14px;padding:16px;font-size:14px;color:var(--muted,#aab2c0);text-align:center}",
      ".bp-flash{outline:2px solid var(--gold,#e7bd45);outline-offset:4px;border-radius:14px;transition:outline-color .3s}",
      "@media(max-width:520px){#mzk-bank-progress{padding:14px}.bp-num b{font-size:17px}.bp-btn{padding:8px 12px;font-size:13px}}"
    ].join("");
    var st = document.createElement("style");
    st.id = "bp-style";
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function ensurePanel() {
    if (panel && document.body.contains(panel)) return panel;
    var firstBox = document.querySelector(".bank-items");
    if (!firstBox) return null;
    injectStyle();

    var host = firstBox.closest ? (firstBox.closest("section") || firstBox.parentNode) : firstBox.parentNode;

    panel = document.createElement("div");
    panel.id = "mzk-bank-progress";
    panel.setAttribute("dir", lang() === "en" ? "ltr" : "rtl");
    panel.innerHTML =
      '<div class="bp-head">' +
        '<span class="bp-kicker" data-bp="kicker"></span>' +
        '<span class="bp-num"><b data-bp="done">0</b><span data-bp="of"></span></span>' +
      '</div>' +
      '<div class="bp-bar"><i data-bp="fill"></i></div>' +
      '<div class="bp-row">' +
        '<span class="bp-pct" data-bp="pct"></span>' +
        '<button type="button" class="bp-btn bp-mist-btn" data-bp="mist"></button>' +
      '</div>' +
      '<p class="bp-note" data-bp="note"></p>';

    mistBox = document.createElement("div");
    mistBox.id = "mzk-bank-mistakes";
    mistBox.setAttribute("dir", panel.getAttribute("dir"));
    mistBox.hidden = true;

    host.parentNode.insertBefore(panel, host);
    host.parentNode.insertBefore(mistBox, host);

    panel.querySelector('[data-bp="mist"]').addEventListener("click", function () {
      if (!wrongKeys.length) return;
      mistOpen = !mistOpen;
      renderMistakes();
      if (mistOpen) mistBox.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return panel;
  }

  function lockedTrial() {
    /* البنك المقفول بيعرض ٥ أسئلة معاينة بس — شريط إنجاز من ٥ هيبقى مضلّل */
    if (document.getElementById("mzk-trial-banner")) return true;
    var st = window.__MZK_LOCK_STATE__;
    return !!(st && st.locked);
  }

  function render() {
    if (rendering) return;
    rendering = true;
    try { paint(); } finally { rendering = false; }
  }

  function paint() {
    scan();
    recount();
    if (!ensurePanel()) return;

    /* مفيش أسئلة ظاهرة (لسه بتحمّل / البنك مقفول) → منعرضش الشريط */
    if (!total || lockedTrial()) {
      panel.hidden = true;
      mistBox.hidden = true;
      return;
    }
    panel.hidden = false;

    var pct = total ? Math.round((solvedCount / total) * 100) : 0;
    panel.setAttribute("dir", lang() === "en" ? "ltr" : "rtl");
    mistBox.setAttribute("dir", panel.getAttribute("dir"));

    panel.querySelector('[data-bp="kicker"]').textContent = T("إنجازك في البنك", "Your progress in this bank");
    panel.querySelector('[data-bp="done"]').textContent = arNum(solvedCount);
    panel.querySelector('[data-bp="of"]').textContent = T(" من " + arNum(total) + " سؤال", " of " + arNum(total) + " questions");
    /* العرض بالنسبة الحقيقية مش المقرّبة — الشريط يبان بيتحرك مع أول إجابة */
    panel.querySelector('[data-bp="fill"]').style.width = (total ? (solvedCount / total) * 100 : 0).toFixed(2) + "%";
    panel.querySelector('[data-bp="pct"]').textContent = (solvedCount > 0 && pct === 0)
      ? T("أقل من ١٪", "under 1%")
      : arNum(pct) + (lang() === "en" ? "%" : "٪");

    var note = panel.querySelector('[data-bp="note"]');
    note.textContent = window.__MZK_COUNT_ALL_CARDS
      ? T("النسبة محسوبة على كل أسئلة البنك.", "The percentage counts every question in this bank.")
      : T("النسبة محسوبة على أسئلة الاختيار من متعدد في البنك ده.",
          "The percentage counts this bank's multiple-choice questions.");

    var btn = panel.querySelector('[data-bp="mist"]');
    btn.className = "bp-btn bp-mist-btn" + (wrongKeys.length ? " has" : " none");
    btn.textContent = wrongKeys.length
      ? (mistOpen ? T("اقفل المراجعة", "Close review") : T("راجع أخطاءك (" + arNum(wrongKeys.length) + ")", "Review your mistakes (" + arNum(wrongKeys.length) + ")"))
      : T("مفيش أخطاء ✓", "No mistakes ✓");

    if (mistOpen) renderMistakes();
  }

  /* الاختيارات بتتعلّم أخضر/أحمر بعد «صحح» — فبنقراها من الكارت وقت العرض */
  function refreshOpts(it) {
    if (!it || !it.card || !it.card.querySelectorAll) return;
    var opts = [];
    [].slice.call(it.card.querySelectorAll(".iq-opt")).forEach(function (o) {
      var l = o.querySelector(".iq-l");
      var t = o.querySelector(".iq-tx");
      opts.push({ letter: l ? l.textContent.trim() : "", text: t ? t.textContent.trim() : "", ok: o.classList.contains("ok") });
    });
    if (opts.length) it.opts = opts;
  }

  function renderMistakes() {
    if (!mistBox) return;
    if (!mistOpen || !wrongKeys.length) {
      mistBox.hidden = true;
      mistBox.innerHTML = "";
      if (!wrongKeys.length) mistOpen = false;
      return;
    }
    mistBox.hidden = false;
    var html = '<h3 class="bp-mist-h">' + T("الأسئلة اللي غلطت فيها", "Questions you got wrong") +
      ' <span>' + T("راجعها وبعدين ارجع للسؤال نفسه", "Review them, then go back to the question") + "</span></h3>";

    wrongKeys.forEach(function (k) {
      var it = info[k];
      if (!it) return;
      refreshOpts(it);
      html += '<div class="bp-mist" data-bp-mist="' + k + '">';
      html += '<div class="bp-mist-q" dir="auto"><span class="bp-n">' + it.num + "</span>" + escapeHtml(it.text) + "</div>";
      if (it.opts.length) {
        html += '<div class="bp-mist-o">';
        var pk = picks[k];
        it.opts.forEach(function (o, oi) {
          var cls = o.ok ? "ok" : (oi === pk ? "bad" : "");
          var mark = o.ok ? "✓ " : (oi === pk ? "✗ " : "");
          html += '<div class="' + cls + '" dir="auto">' + mark + escapeHtml(o.letter) + " — " + escapeHtml(o.text) + "</div>";
        });
        html += "</div>";
      }
      if (it.ans) html += '<div class="bp-mist-a">' + it.ans + "</div>";
      html += '<button type="button" class="bp-go" data-bp-go="' + k + '">' + T("↑ روح للسؤال في البنك", "↑ Go to the question") + "</button>";
      html += "</div>";
    });
    mistBox.innerHTML = html;

    [].slice.call(mistBox.querySelectorAll("[data-bp-go]")).forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-bp-go");
        var it = info[k];
        if (!it || !it.card) return;
        it.card.scrollIntoView({ behavior: "smooth", block: "center" });
        it.card.classList.add("bp-flash");
        setTimeout(function () { it.card.classList.remove("bp-flash"); }, 1600);
      });
    });
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------------- التسجيل ---------------- */
  function setState(key, val) {
    if (!key) return;
    if (state[key] === 1 && val === 0) return;    /* اللي اتحل صح يفضل محسوب */
    if (state[key] === val) return;
    state[key] = val;
    dirty[key] = 1;
    writeLocal();
    render();
    queuePush();
  }

  function gradeCard(card) {
    if (!card || !card.dataset.bpKey) return;
    var fb = card.querySelector(".iq-fb");
    if (!fb) return;
    var txt = fb.textContent || "";
    var key = card.dataset.bpKey;
    if (fb.classList.contains("good") || txt.indexOf("✓") !== -1) { setState(key, 1); return; }
    if (fb.classList.contains("bad") && (txt.indexOf("✗") !== -1 || /غلط/.test(txt))) {
      var sel = card.querySelector(".iq-opt input:checked");
      if (sel) {
        var v = parseInt(sel.value, 10);
        if (!isNaN(v)) { picks[key] = v; writeLocal(); }
      }
      setState(key, 0);
    }
  }

  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("button.iq-check") : null;
    if (!btn) return;
    var card = btn.closest(".iq-card");
    if (!card) return;
    setTimeout(function () { gradeCard(card); }, 0);
  }, true);

  /* ---------------- Supabase ---------------- */
  function api(path, opts) {
    opts = opts || {};
    var s = readSession();
    var token = s ? s.access_token : SUPABASE_KEY;
    var headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
    headers.Authorization = "Bearer " + token;
    if (opts.prefer) headers.Prefer = opts.prefer;
    return fetch(SUPABASE_URL + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      if (!res.ok) return { ok: false, status: res.status };
      if (opts.raw) return { ok: true };
      return res.text().then(function (t) {
        var d = null;
        try { d = t ? JSON.parse(t) : null; } catch (e) {}
        return { ok: true, data: d };
      });
    }, function () { return { ok: false, status: 0 }; });
  }

  function mergeRemote(rows) {
    var changed = false;
    (rows || []).forEach(function (r) {
      if (!r || !r.qkey) return;
      var v = r.ok ? 1 : 0;
      if (state[r.qkey] === undefined || v > state[r.qkey]) { state[r.qkey] = v; changed = true; }
      if (r.pick !== null && r.pick !== undefined) picks[r.qkey] = r.pick;
    });
    if (changed) { writeLocal(); render(); }
  }

  function fetchRemote() {
    if (!uid) return;
    api("/rest/v1/" + TABLE + "?select=qkey,ok,pick&scope=eq." + encodeURIComponent(scope) +
        "&user_id=eq." + encodeURIComponent(uid)).then(function (r) {
      if (!r.ok) return;                     /* الجدول لسه مش موجود؟ نكمل محلي */
      mergeRemote(r.data);
    });
  }

  function queuePush() {
    if (!uid || !readSession()) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, 900);
  }

  function pushNow() {
    if (!uid || syncing) return;
    var s = readSession();
    if (!s) return;
    var rows = [];
    for (var k in dirty) {
      if (!Object.prototype.hasOwnProperty.call(dirty, k)) continue;
      rows.push({ user_id: uid, scope: scope, qkey: k, ok: state[k] === 1, pick: (picks[k] === undefined ? null : picks[k]), updated_at: new Date().toISOString() });
    }
    if (!rows.length) return;
    syncing = true;
    var sent = rows.slice();
    api("/rest/v1/" + TABLE + "?on_conflict=user_id,scope,qkey", {
      method: "POST",
      body: rows,
      prefer: "resolution=merge-duplicates,return=minimal",
      raw: true
    }).then(function (r) {
      syncing = false;
      if (r.ok) {
        sent.forEach(function (row) { delete dirty[row.qkey]; });
      } else if (r.status === 401) {
        /* التوكن خلص — بنكمل محلي وهنحاول تاني مع أول إجابة جديدة */
      }
    }, function () { syncing = false; });
  }

  /* ---------------- التشغيل ---------------- */
  function boot() {
    var sess = readSession();
    uid = (sess && sess.user && sess.user.id) || "";
    var local = readLocal();
    /* جهاز مستخدم فيه بيانات حساب تاني: منرميهاش لحساب جديد */
    if (local && local.uid && uid && local.uid !== uid) local = null;
    state = (local && local.q) || {};
    picks = (local && local.p) || {};
    render();
    fetchRemote();
    /* الكروت بتترسم متأخر (bank-data بيجيب الأسئلة من السيرفر) */
    setTimeout(render, 1200);
    setTimeout(render, 2600);
    setTimeout(render, 5000);
  }

  document.addEventListener("bankItemsReady", function () { setTimeout(render, 60); });
  window.addEventListener("load", function () { setTimeout(render, 120); });
  window.addEventListener("site:lang", function () { render(); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* أي كروت جديدة بعد كده */
  try {
    var mo = new MutationObserver(function (records) {
      var outside = false;
      for (var ri = 0; ri < records.length; ri += 1) {
        var t = records[ri].target;
        if (t && t.closest && t.closest("#mzk-bank-progress,#mzk-bank-mistakes")) continue;
        outside = true;
        break;
      }
      if (!outside) return;
      clearTimeout(mo._t);
      mo._t = setTimeout(function () { if (document.querySelector(".iq-card")) render(); }, 250);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  } catch (e) {}

  window.MzkBankProgress = { render: render, state: state };
})();
