/* ==========================================================
   المواد والدروس — عرض المحتوى الحقيقي اللي على الموقع
   ونشر/إخفاء أي مادة أو فصل أو درس. الإخفاء بيتطبق على الموقع
   عن طريق content-visibility.js (الصفحة بتتقفل ولينكاتها بتتشال).
   ========================================================== */
(function () {
  "use strict";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function arNum(n) { return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); }); }

  function mountContentTab(container, deps) {
    var sb = deps.sb;
    var toast = deps.toast || function () {};
    var p = "cn";
    var state = { rows: [], q: "", status: "all", kind: "all", open: {} };

    container.innerHTML =
      '<div class="stats-grid">' +
      '  <article class="stat-card"><span>المواد</span><strong id="' + p + '-cSubj">—</strong><small>أقسام على الموقع</small></article>' +
      '  <article class="stat-card"><span>الفصول</span><strong id="' + p + '-cChap">—</strong><small>فصول مسجّلة</small></article>' +
      '  <article class="stat-card"><span>الدروس</span><strong id="' + p + '-cLes">—</strong><small>دروس مسجّلة</small></article>' +
      '  <article class="stat-card"><span>مخفي</span><strong id="' + p + '-cHid">—</strong><small>صفحات متقفلة دلوقتي</small></article>' +
      "</div>" +
      '<section class="card">' +
      '  <div class="toolbar"><div><h2 style="margin:0">المواد والدروس</h2>' +
      '    <div class="smallmuted">دي الصفحات الحقيقية اللي على الموقع. «إخفاء» بيقفل الصفحة على الطالب ويشيل لينكها من القوائم، و«نشر» بيرجّعها.</div></div>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '      <button class="btn" id="' + p + '-add" type="button">+ إضافة عنصر</button>' +
      '      <button class="btn secondary" id="' + p + '-refresh" type="button">تحديث</button>' +
      "    </div></div>" +
      '  <div id="' + p + '-msg"></div>' +
      '  <div class="list-toolbar" style="grid-template-columns:minmax(0,1.4fr) minmax(0,.9fr) minmax(0,.9fr)">' +
      '    <input id="' + p + '-search" type="search" placeholder="ابحث باسم المادة أو الدرس أو اسم الصفحة…">' +
      '    <select id="' + p + '-kind"><option value="all">كل الأنواع</option><option value="subject">مواد</option><option value="chapter">فصول</option><option value="lesson">دروس</option></select>' +
      '    <select id="' + p + '-status"><option value="all">كل الحالات</option><option value="published">منشور</option><option value="draft">مخفي</option><option value="soon">قريباً</option></select>' +
      "  </div>" +
      '  <div class="result-row"><span class="result-count" id="' + p + '-count">جارٍ التحميل…</span></div>' +
      '  <div id="' + p + '-list" class="list"><div class="empty">جارٍ التحميل…</div></div>' +
      "</section>" +
      '<section class="card" id="' + p + '-formCard" style="margin-top:16px;display:none">' +
      '  <div class="toolbar"><div><h2 style="margin:0" id="' + p + '-formTitle">إضافة عنصر</h2>' +
      '    <div class="smallmuted">العنصر لازم يشاور على صفحة موجودة فعلًا على الموقع.</div></div>' +
      '    <button class="btn secondary" id="' + p + '-close" type="button">إغلاق</button></div>' +
      '  <form id="' + p + '-form"><div class="grid">' +
      '    <div><label for="f-' + p + '-kind">النوع *</label><select id="f-' + p + '-kind"><option value="lesson">درس</option><option value="chapter">فصل</option><option value="subject">مادة</option></select></div>' +
      '    <div><label for="f-' + p + '-parent">تابع لـ</label><select id="f-' + p + '-parent"></select></div>' +
      '    <div class="full"><label for="f-' + p + '-title">الاسم *</label><input id="f-' + p + '-title" required></div>' +
      '    <div class="full"><label for="f-' + p + '-url">رابط الصفحة</label><input id="f-' + p + '-url" dir="ltr" placeholder="lesson2-summary.html">' +
      '      <div class="smallmuted" id="' + p + '-urlHint">اسم ملف الصفحة زي ما هو على الموقع (بينتهي بـ .html).</div></div>' +
      '    <div><label for="f-' + p + '-status">الحالة</label><select id="f-' + p + '-status"><option value="published">منشور</option><option value="draft">مخفي</option><option value="soon">قريباً</option></select></div>' +
      "  </div>" +
      '  <div class="actions"><button class="btn" type="submit">حفظ</button>' +
      '    <button class="btn secondary" type="button" id="' + p + '-cancel">إلغاء</button>' +
      '    <button class="btn secondary" type="button" id="' + p + '-check">اختبر الصفحة</button></div>' +
      '    <div id="' + p + '-formMsg"></div></form>' +
      "</section>";

    var $ = function (id) { return document.getElementById(id); };
    function note(id, text, type) {
      var el = $(id);
      if (!el) return;
      el.textContent = text || "";
      el.className = "notice" + (text ? (type ? " " + type : "") : " hidden");
    }
    function byId(id) { return state.rows.filter(function (r) { return r.id === id; })[0]; }
    function children(id) { return state.rows.filter(function (r) { return r.parent_id === id; }); }
    function statusBadge(st) {
      if (st === "published") return '<span class="st-badge ok">منشور</span>';
      if (st === "soon") return '<span class="st-badge" style="color:#e9c46a;border-color:#e9c46a">قريباً</span>';
      return '<span class="st-badge bad">مخفي</span>';
    }

    function matches(r) {
      if (state.kind !== "all" && r.kind !== state.kind) return false;
      if (state.status !== "all" && r.status !== state.status) return false;
      if (!state.q) return true;
      var hay = (r.title + " " + (r.page_url || "")).toLowerCase();
      return hay.indexOf(state.q.toLowerCase()) > -1;
    }

    function rowHtml(r, depth) {
      var kids = children(r.id);
      var open = state.open[r.id];
      var indent = depth * 18;
      var canToggle = r.status === "published" || r.status === "draft";
      return '<article class="st-card" style="margin-inline-start:' + indent + 'px">' +
        '<div class="st-top"><div style="min-width:0">' +
        '<div class="st-name" style="font-size:14px">' + esc(r.title) + "</div>" +
        '<div class="st-mail" dir="ltr" style="font-size:11.5px">' + esc(r.page_url || "—") + "</div></div>" +
        statusBadge(r.status) + "</div>" +
        '<div class="st-foot"><span class="smallmuted">' +
        (r.kind === "subject" ? "مادة" : r.kind === "chapter" ? "فصل" : "درس") +
        (kids.length ? " · " + arNum(kids.length) + " عنصر جوّاه" : "") + "</span>" +
        '<span style="display:flex;gap:6px;flex-wrap:wrap">' +
        (r.page_url ? '<a class="st-btn" href="' + esc(r.page_url) + '" target="_blank" rel="noopener">فتح</a>' : "") +
        (kids.length ? '<button class="st-btn" data-act="toggle" data-id="' + esc(r.id) + '" type="button">' + (open ? "طيّ" : "عرض") + "</button>" : "") +
        '<button class="st-btn" data-act="edit" data-id="' + esc(r.id) + '" type="button">تعديل</button>' +
        (canToggle ? '<button class="st-btn ' + (r.status === "published" ? "danger" : "ok") + '" data-act="status" data-id="' + esc(r.id) + '" data-status="' + (r.status === "published" ? "draft" : "published") + '" type="button">' + (r.status === "published" ? "إخفاء" : "نشر") + "</button>" : "") +
        "</span></div></article>" +
        (open ? kids.map(function (k) { return rowHtml(k, depth + 1); }).join("") : "");
    }

    function render() {
      var host = $("cn-list");
      var shown = state.rows.filter(matches);
      $("cn-count").textContent = "العناصر: " + arNum(shown.length);
      if (!shown.length) { host.innerHTML = '<div class="empty">مفيش عناصر مطابقة.</div>'; return; }
      var roots = shown.filter(function (r) { return !r.parent_id || !byId(r.parent_id); });
      host.innerHTML = roots.map(function (r) { return rowHtml(r, 0); }).join("");
    }

    function fillStats() {
      var s = state.rows.filter(function (r) { return r.kind === "subject"; }).length;
      var c = state.rows.filter(function (r) { return r.kind === "chapter"; }).length;
      var l = state.rows.filter(function (r) { return r.kind === "lesson"; }).length;
      var h = state.rows.filter(function (r) { return r.status !== "published" && r.page_url; }).length;
      $("cn-cSubj").textContent = arNum(s);
      $("cn-cChap").textContent = arNum(c);
      $("cn-cLes").textContent = arNum(l);
      $("cn-cHid").textContent = arNum(h);
    }

    function fillParents(kind, selected) {
      var wanted = kind === "chapter" ? "subject" : kind === "lesson" ? "chapter" : "";
      var opts = '<option value="">بدون أب</option>';
      if (wanted) {
        state.rows.filter(function (r) { return r.kind === wanted; }).forEach(function (r) {
          opts += '<option value="' + esc(r.id) + '">' + esc(r.title) + "</option>";
        });
      }
      $("f-cn-parent").innerHTML = opts;
      $("f-cn-parent").value = selected || "";
    }

    async function load() {
      var r = await sb.rpc("admin_content_tree");
      if (r.error) throw r.error;
      state.rows = r.data || [];
      fillStats();
      render();
    }

    function openForm(item) {
      $("cn-formCard").style.display = "";
      $("cn-formTitle").textContent = item ? "تعديل: " + item.title : "إضافة عنصر";
      $("f-cn-kind").value = item ? item.kind : "lesson";
      fillParents(item ? item.kind : "lesson", item ? item.parent_id : "");
      $("f-cn-title").value = item ? item.title : "";
      $("f-cn-url").value = item ? (item.page_url || "") : "";
      $("f-cn-status").value = item ? item.status : "published";
      note("cn-formMsg", "");
      $("cn-formCard").dataset.id = item ? item.id : "";
      $("cn-formCard").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    $("f-cn-kind").addEventListener("change", function () { fillParents(this.value, ""); });
    $("cn-add").addEventListener("click", function () { openForm(null); });
    $("cn-close").addEventListener("click", function () { $("cn-formCard").style.display = "none"; });
    $("cn-cancel").addEventListener("click", function () { $("cn-formCard").style.display = "none"; });
    $("cn-refresh").addEventListener("click", function () {
      load().then(function () { toast("اتحدّث"); }).catch(function (e) { note("cn-msg", e.message || String(e), "error"); });
    });
    $("cn-search").addEventListener("input", function () { state.q = this.value.trim(); render(); });
    $("cn-kind").addEventListener("change", function () { state.kind = this.value; render(); });
    $("cn-status").addEventListener("change", function () { state.status = this.value; render(); });

    $("cn-check").addEventListener("click", async function () {
      var url = $("f-cn-url").value.trim();
      if (!url) { note("cn-formMsg", "اكتب اسم الصفحة الأول.", "error"); return; }
      try {
        var res = await fetch(url, { method: "HEAD", cache: "no-store" });
        if (res.ok) note("cn-formMsg", "الصفحة موجودة على الموقع ✓", "success");
        else note("cn-formMsg", "الصفحة مش موجودة (" + res.status + ") — راجع اسم الملف.", "error");
      } catch (e) {
        note("cn-formMsg", "مش قادر أتأكد من الصفحة: " + (e.message || e), "error");
      }
    });

    $("cn-list").addEventListener("click", async function (ev) {
      var btn = ev.target.closest("button[data-act]");
      if (!btn) return;
      var id = btn.dataset.id;
      if (btn.dataset.act === "toggle") { state.open[id] = !state.open[id]; render(); return; }
      if (btn.dataset.act === "edit") { var it = byId(id); if (it) openForm(it); return; }
      if (btn.dataset.act === "status") {
        var row = byId(id);
        var to = btn.dataset.status;
        if (to === "draft" && !window.confirm("هتخفي «" + (row.title || "") + "» عن الطلاب. الصفحة هتتقفل ولينكها هيتشال من القوائم. نكمل؟")) return;
        btn.disabled = true;
        try {
          var r = await sb.rpc("admin_content_set_status", { p_id: id, p_status: to });
          if (r.error) throw r.error;
          toast(to === "published" ? "اتنشر" : "اتخفي");
          await load();
        } catch (e) { btn.disabled = false; note("cn-msg", "مش قادر أغيّر الحالة: " + (e.message || e), "error"); }
      }
    });

    $("cn-form").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var id = $("cn-formCard").dataset.id || null;
      var payload = {
        p_id: id,
        p_parent: $("f-cn-parent").value || null,
        p_kind: $("f-cn-kind").value,
        p_title: $("f-cn-title").value.trim(),
        p_page_url: $("f-cn-url").value.trim(),
        p_status: $("f-cn-status").value
      };
      try {
        var r = await sb.rpc("admin_content_save", payload);
        if (r.error) throw r.error;
        toast(id ? "اتحفظ التعديل" : "اتضاف العنصر");
        $("cn-formCard").style.display = "none";
        await load();
      } catch (e) {
        note("cn-formMsg", "مش قادر أحفظ: " + (e.message || e), "error");
      }
    });

    load().catch(function (e) {
      $("cn-list").innerHTML = '<div class="empty">مش قادر أحمّل المحتوى: ' + esc(e.message || e) + "</div>";
    });
    return { load: load };
  }

  window.mountContentTab = mountContentTab;
})();
