/* ==========================================================
   بنوك الأسئلة — إدارة أسئلة الموقع من اللوحة
   بتقرا وتكتب على نفس الجدول اللي صفحات البنوك بتقرا منه
   (bank_items عن طريق الدوال الإدارية admin_bank_*).
   الحذف بيتحفظ في bank_items_archive الأول.
   ========================================================== */
(function () {
  "use strict";

  var BANKS = [
    ["math-official-exams", "امتحانات الرياضيات الرسمية"],
    ["question-bank", "الفيزياء"],
    ["chemistry-question-bank", "الكيمياء"],
    ["biology-question-bank", "الأحياء"],
    ["geology-question-bank", "الجيولوجيا"],
    ["statistics-question-bank", "الإحصاء"],
    ["geography-question-bank", "الجغرافيا"],
    ["history-question-bank", "التاريخ"],
    ["english-question-bank", "الإنجليزية"],
    ["english-islamic-question-bank", "إسلاميك (إنجليزي)"],
    ["french-question-bank", "الفرنسية"],
    ["arabic-question-bank", "اللغة العربية"],
    ["arabic-aam-question-bank", "اللغة العربية (عام)"],
    ["nahw-question-bank", "النحو"],
    ["sarf-question-bank", "الصرف"],
    ["balagha-question-bank", "البلاغة"],
    ["adab-question-bank", "الأدب"],
    ["inshaa-question-bank", "الإنشاء"],
    ["mutalaa-question-bank", "المطالعة"],
    ["nusus-appendix", "ملحق تدريبات النصوص"],
    ["tafsir-question-bank", "التفسير"],
    ["quran-question-bank", "القرآن الكريم"],
    ["fiqh-question-bank", "الفقه"],
    ["hadith-question-bank", "الحديث"],
    ["tawheed-question-bank", "التوحيد"],
    ["mirath-question-bank", "الميراث"]
  ];

  var PREVIEW_CSS = [
    "body{background:#0b1220;color:#eef1f6;font-family:Tahoma,Arial,sans-serif;margin:0;padding:14px;direction:rtl}",
    ".qcard{padding:16px;background:#131c2c;border:1px solid #2a3550;border-radius:14px}",
    ".qhead{display:flex;align-items:center;gap:10px;margin-bottom:10px}",
    ".qnum{width:30px;height:30px;display:grid;place-items:center;border-radius:9px;background:rgba(233,196,106,.1);border:1px solid #2a3550;color:#e9c46a;font-weight:800}",
    ".qtag{color:#9aa4b8;font-size:12.5px}",
    ".qtext{font-size:15.5px;line-height:1.9}",
    ".figwrap{margin:12px 0;padding:10px;background:#0d1523;border:1px solid #2a3550;border-radius:12px}",
    ".figwrap svg{display:block;width:100%;height:auto;max-height:220px;margin:auto}",
    ".opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:12px}",
    ".opt{display:flex;align-items:flex-start;gap:8px;padding:9px 11px;border:1px solid #2a3550;border-radius:11px;background:rgba(233,196,106,.04);color:#eef1f6;font:inherit;font-size:14.5px;text-align:right}",
    ".opt .ol{flex:none;width:24px;height:24px;display:grid;place-items:center;border-radius:8px;background:rgba(233,196,106,.12);border:1px solid #2a3550;color:#e9c46a;font-weight:800;font-size:13px}",
    ".opt.right{border-color:#3fbf7f;background:rgba(63,191,127,.14)}",
    ".m{font-family:Consolas,monospace;color:#9fd3ff}",
    "details.qa{border:1px solid #2a3550;border-radius:12px;padding:10px 12px;margin:8px 0;background:#131c2c}",
    "details.qa summary{cursor:pointer;font-weight:bold}",
    ".qa-a{margin-top:8px;color:#c9d3e4;line-height:1.9}",
    "h3{color:#e9c46a;font-size:17px}",
    "svg text{direction:ltr;unicode-bidi:isolate}",
    ".m,.num,.sym{direction:ltr;unicode-bidi:isolate}",
    "img{max-width:100%;height:auto}",
    ".sol,.solution{margin-top:10px;padding:10px;border:1px dashed #2a3550;border-radius:10px;color:#c9d3e4}"
  ].join("\n");

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function arNum(n) {
    return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); });
  }
  function plain(html) {
    var d = document.createElement("div");
    d.innerHTML = String(html || "");
    var t = (d.textContent || "").replace(/\s+/g, " ").trim();
    return t;
  }
  function kindLabel(k) {
    return k === "solution" ? "حل" : k === "text" ? "شرح" : k === "heading" ? "عنوان قسم" : "سؤال";
  }
  function secLabel(sec) {
    var s = String(sec || "");
    var MD = { hn: "الحنفي", sh: "الشافعي" };
    var m = /^(hn|sh)-(drills|exam26|exam26s)$/.exec(s);
    if (m) {
      if (m[2] === "drills") return "أسئلة الدروس — " + MD[m[1]];
      return "أسئلة — " + (m[2] === "exam26" ? "علمي" : "أدبي") + " (" + MD[m[1]] + ")";
    }
    var map = {
      drills: "أسئلة الدروس", past: "أسئلة امتحانات سابقة", essay: "أسئلة مقالية",
      mcq: "اختيار من متعدد", exam26: "امتحان — علمي", exam26s: "امتحان — أدبي",
      solutions: "الحلول", notes: "ملاحظات"
    };
    if (map[s]) return map[s];
    var n = /^n26-(\d+)$/.exec(s);
    if (n) return "نموذج " + arNum(n[1]);
    var u = /^s(\d+)$/.exec(s);
    if (u) return "الوحدة " + arNum(u[1]);
    return s;
  }

  function bankLabel(scope) {
    for (var i = 0; i < BANKS.length; i += 1) if (BANKS[i][0] === scope) return BANKS[i][1];
    return scope || "—";
  }

  function mountBanks(container, deps) {
    var sb = deps.sb;
    var toast = deps.toast || function () {};
    var p = "bk";
    var state = { scope: "question-bank", section: "", q: "", offset: 0, limit: 25, total: 0, items: [], overview: [], sections: [], editing: null };

    container.innerHTML =
      '<div class="stats-grid">' +
      '  <article class="stat-card"><span>البنوك</span><strong id="' + p + '-cBanks">—</strong><small>بنوك مسجّلة في قاعدة البيانات</small></article>' +
      '  <article class="stat-card"><span>كل الأسئلة</span><strong id="' + p + '-cAll">—</strong><small>مجموع كل البنوك</small></article>' +
      '  <article class="stat-card"><span>البنك المفتوح</span><strong id="' + p + '-cCur" style="font-size:16px">—</strong><small id="' + p + '-cCurSub">—</small></article>' +
      "</div>" +
      '<section class="card">' +
      '  <div class="toolbar"><div><h2 style="margin:0">بنوك الأسئلة</h2>' +
      '    <div class="smallmuted">نفس الأسئلة اللي الطالب بيشوفها في صفحات البنوك. أي تعديل هنا يظهر على الموقع فورًا.</div></div>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '      <button class="btn" id="' + p + '-add" type="button">+ سؤال جديد</button>' +
      '      <button class="btn secondary" id="' + p + '-export" type="button">نسخة احتياطية JSON</button>' +
      "    </div></div>" +
      '  <div id="' + p + '-msg"></div>' +
      '  <div class="list-toolbar" style="grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1.4fr) auto">' +
      '    <select id="' + p + '-bank"></select>' +
      '    <select id="' + p + '-section"><option value="">كل الأقسام</option></select>' +
      '    <input id="' + p + '-search" type="search" placeholder="ابحث في نص الأسئلة…">' +
      '    <button class="btn secondary" id="' + p + '-go" type="button">بحث</button>' +
      "  </div>" +
      '  <div class="result-row"><span class="result-count" id="' + p + '-count">جارٍ التحميل…</span>' +
      '    <span class="smallmuted" id="' + p + '-hint"></span></div>' +
      '  <div id="' + p + '-list" class="list"><div class="empty">جارٍ التحميل…</div></div>' +
      '  <div class="actions" style="margin-top:12px"><button class="btn secondary" id="' + p + '-more" type="button" style="display:none">عرض المزيد</button></div>' +
      "</section>" +
      '<section class="card" id="' + p + '-formCard" style="margin-top:16px;display:none">' +
      '  <div class="toolbar"><div><h2 style="margin:0" id="' + p + '-formTitle">تعديل سؤال</h2>' +
      '    <div class="smallmuted">عدّل النص أو الخيارات، وشوف المعاينة على اليمين قبل الحفظ.</div></div>' +
      '    <button class="btn secondary" id="' + p + '-close" type="button">إغلاق</button></div>' +
      '  <form id="' + p + '-form"><div class="grid">' +
      '    <div><label for="f-' + p + '-scope">البنك *</label><select id="f-' + p + '-scope"></select></div>' +
      '    <div><label for="f-' + p + '-section">القسم *</label><input id="f-' + p + '-section" list="' + p + '-sections" required>' +
      '      <datalist id="' + p + '-sections"></datalist></div>' +
      '    <div><label for="f-' + p + '-pos">الترتيب داخل القسم</label><input id="f-' + p + '-pos" type="number" min="1" placeholder="آخر القسم"></div>' +
      '    <div><label for="f-' + p + '-kind">النوع</label><select id="f-' + p + '-kind">' +
      '      <option value="question">سؤال</option><option value="solution">حل</option>' +
      '      <option value="text">شرح</option><option value="heading">عنوان قسم</option></select></div>' +
      '    <div class="full"><label for="f-' + p + '-html">نص السؤال (HTML)</label>' +
      '      <textarea id="f-' + p + '-html" rows="14" dir="ltr" style="font-family:Consolas,monospace;font-size:12.5px" required></textarea>' +
      '      <div class="smallmuted">لو مش عارف تكتب HTML، اضغط «قالب سؤال» وجاوب على الأسئلة في النموذج السريع.</div></div>' +
      '    <div class="full"><div class="toolbar" style="margin:0"><div><b>معاينة</b> <span class="smallmuted">زي اللي الطالب بيشوفه</span></div>' +
      '      <div style="display:flex;gap:8px"><button class="btn secondary small" id="' + p + '-tpl" type="button">قالب سؤال</button>' +
      '      <button class="btn secondary small" id="' + p + '-refreshPrev" type="button">تحديث المعاينة</button></div></div>' +
      '      <iframe id="' + p + '-prev" style="width:100%;height:320px;border:1px solid var(--line);border-radius:12px;background:#0b1220"></iframe></div>' +
      "  </div>" +
      '  <div class="actions"><button class="btn" type="submit" id="' + p + '-save">حفظ</button>' +
      '    <button class="btn secondary" type="button" id="' + p + '-cancel">إلغاء</button></div>' +
      '    <div id="' + p + '-formMsg"></div></form>' +
      "</section>" +
      '<section class="card" id="' + p + '-viewCard" style="margin-top:16px;display:none">' +
      '  <div class="toolbar"><div><h2 style="margin:0">معاينة السؤال</h2><div class="smallmuted" id="' + p + '-viewMeta"></div></div>' +
      '    <div style="display:flex;gap:8px"><button class="btn small" id="' + p + '-viewEdit" type="button">تعديل</button>' +
      '    <button class="btn secondary small" id="' + p + '-viewClose" type="button">إغلاق</button></div></div>' +
      '  <iframe id="' + p + '-view" style="width:100%;height:420px;border:1px solid var(--line);border-radius:12px;background:#0b1220"></iframe>' +
      "</section>";

    var $ = function (id) { return document.getElementById(id); };
    function note(id, text, type) {
      var el = $(id);
      if (!el) return;
      el.textContent = text || "";
      el.className = "notice" + (text ? (type ? " " + type : "") : " hidden");
    }
    function frame(iframe, html) {
      if (!iframe) return;
      iframe.srcdoc = "<!doctype html><html dir=\"rtl\"><head><meta charset=\"utf-8\"><style>" + PREVIEW_CSS +
        "</style></head><body>" + (html || "") + "</body></html>";
    }

    function fillBanks() {
      var total = 0;
      var counts = {};
      state.overview.forEach(function (r) { counts[r.scope] = r.total; total += Number(r.total || 0); });
      $("bk-cBanks").textContent = arNum(state.overview.length);
      $("bk-cAll").textContent = arNum(total);

      var opts = BANKS.map(function (b) {
        var n = counts[b[0]] == null ? "—" : arNum(counts[b[0]]);
        return '<option value="' + esc(b[0]) + '">' + esc(b[1]) + " — " + n + " سؤال</option>";
      }).join("");
      var known = {};
      BANKS.forEach(function (b) { known[b[0]] = 1; });
      state.overview.forEach(function (r) {
        if (!known[r.scope]) opts += '<option value="' + esc(r.scope) + '">' + esc(r.scope) + " — " + arNum(r.total) + " سؤال</option>";
      });
      $("bk-bank").innerHTML = opts;
      $("f-bk-scope").innerHTML = opts;
      $("bk-bank").value = state.scope;
      $("f-bk-scope").value = state.scope;
      $("bk-cCur").textContent = bankLabel(state.scope);
      $("bk-cCurSub").textContent = arNum(counts[state.scope] || 0) + " سؤال";
    }

    function fillSections() {
      var sel = $("bk-section");
      sel.innerHTML = '<option value="">كل الأقسام</option>' + state.sections.map(function (s) {
        return '<option value="' + esc(s.section) + '">' + esc(secLabel(s.section)) + " (" + arNum(s.n) + ")</option>";
      }).join("");
      sel.value = state.section || "";
      $("bk-sections").innerHTML = state.sections.map(function (s) {
        return '<option value="' + esc(s.section) + '"></option>';
      }).join("");
    }

    function renderList() {
      var host = $("bk-list");
      $("bk-count").textContent = "الصفوف في الفلتر: " + arNum(state.total) + " — المعروض " + arNum(state.items.length);
      $("bk-hint").textContent = state.q ? 'بحث في: «' + state.q + "»" : "";
      $("bk-more").style.display = state.items.length < state.total ? "" : "none";
      if (!state.items.length) {
        host.innerHTML = '<div class="empty">مفيش أسئلة مطابقة. جرّب بحث تاني أو قسم تاني.</div>';
        return;
      }
      host.innerHTML = state.items.map(function (it, i) {
        var text = plain(it.html);
        if (text.length > 220) text = text.slice(0, 220) + "…";
        return '<article class="st-card">' +
          '<div class="st-top"><div style="min-width:0"><div class="st-name" style="font-size:13.5px;font-weight:normal;line-height:1.9">' +
          esc(text || "(بدون نص)") + "</div></div>" +
          '<span class="st-badge ok">' + esc(kindLabel(it.kind)) + "</span></div>" +
          '<div class="st-meta"><span class="st-chip">' + esc(secLabel(it.section)) + '</span><span class="st-chip">#' + arNum(it.pos) + "</span>" +
          '<span class="st-chip">id ' + esc(it.id) + "</span></div>" +
          '<div class="st-foot"><span class="smallmuted">' + esc(secLabel(it.section)) + " · " + esc(bankLabel(it.scope)) + "</span>" +
          '<span style="display:flex;gap:6px;flex-wrap:wrap">' +
          '<button class="st-btn" type="button" data-act="view" data-i="' + i + '">معاينة</button>' +
          '<button class="st-btn" type="button" data-act="edit" data-i="' + i + '">تعديل</button>' +
          '<button class="st-btn danger" type="button" data-act="del" data-i="' + i + '">حذف</button>' +
          "</span></div></article>";
      }).join("");
    }

    async function loadOverview() {
      var r = await sb.rpc("admin_banks_overview");
      if (r.error) throw r.error;
      state.overview = r.data || [];
      /* العدّاد القديم كان بيعدّ kind='question' بس، فبنوك الرياضيات (json/text) كانت بتظهر 0.
         بنكمّل العدد من عدد صفوف البنك نفسه للبنوك اللي طلعت 0. */
      var zeros = state.overview.filter(function (x) { return Number(x.total || 0) === 0; });
      await Promise.all(zeros.map(async function (x) {
        try {
          var t = await sb.rpc("admin_bank_items", { p_scope: x.scope, p_section: null, p_q: null, p_limit: 1, p_offset: 0 });
          if (!t.error && t.data) x.total = Number(t.data.total || 0);
        } catch (e) {}
      }));
      fillBanks();
    }

    async function loadSections() {
      var r = await sb.rpc("admin_bank_sections", { p_scope: state.scope });
      if (r.error) throw r.error;
      state.sections = r.data || [];
      fillSections();
    }

    async function loadList(reset) {
      if (reset) { state.offset = 0; state.items = []; }
      note("bk-msg", "");
      var r = await sb.rpc("admin_bank_items", {
        p_scope: state.scope,
        p_section: state.section || null,
        p_q: state.q || null,
        p_limit: state.limit,
        p_offset: state.offset
      });
      if (r.error) throw r.error;
      var d = r.data || {};
      state.total = Number(d.total || 0);
      state.items = reset ? (d.items || []) : state.items.concat(d.items || []);
      renderList();
    }

    async function refresh() {
      try {
        $("bk-list").innerHTML = '<div class="empty">جارٍ التحميل…</div>';
        await loadOverview();
        await loadSections();
        await loadList(true);
      } catch (e) {
        $("bk-list").innerHTML = '<div class="empty">مش قادر أحمّل الأسئلة: ' + esc(e.message || e) + "</div>";
      }
    }

    function openForm(item, presetScope) {
      state.editing = item || null;
      $("bk-formCard").style.display = "";
      $("bk-viewCard").style.display = "none";
      $("bk-formTitle").textContent = item ? "تعديل سؤال #" + item.id : "سؤال جديد";
      $("f-bk-scope").value = item ? item.scope : (presetScope || state.scope);
      $("f-bk-section").value = item ? item.section : (state.section || "");
      $("f-bk-pos").value = item ? item.pos : "";
      $("f-bk-kind").value = item ? item.kind : "question";
      $("f-bk-html").value = item ? item.html : "";
      note("bk-formMsg", "");
      frame($("bk-prev"), item ? item.html : "");
      $("bk-formCard").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function closeForm() {
      state.editing = null;
      $("bk-formCard").style.display = "none";
      note("bk-formMsg", "");
    }

    function openView(it) {
      $("bk-viewCard").style.display = "";
      $("bk-viewMeta").textContent = bankLabel(it.scope) + " · " + it.section + " · #" + it.pos + " · id " + it.id;
      frame($("bk-view"), it.html);
      $("bk-viewEdit").dataset.id = it.id;
      $("bk-viewCard").scrollIntoView({ behavior: "smooth", block: "start" });
    }

    /* ---------- أحداث ---------- */
    $("bk-bank").addEventListener("change", function () {
      state.scope = this.value;
      state.section = "";
      state.q = "";
      $("bk-search").value = "";
      refresh();
    });
    $("bk-section").addEventListener("change", function () {
      state.section = this.value;
      loadList(true).catch(function (e) { note("bk-msg", e.message || String(e), "error"); });
    });
    $("bk-go").addEventListener("click", function () {
      state.q = $("bk-search").value.trim();
      loadList(true).catch(function (e) { note("bk-msg", e.message || String(e), "error"); });
    });
    $("bk-search").addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { ev.preventDefault(); $("bk-go").click(); }
    });
    $("bk-more").addEventListener("click", function () {
      state.offset = state.items.length;
      loadList(false).catch(function (e) { note("bk-msg", e.message || String(e), "error"); });
    });
    $("bk-add").addEventListener("click", function () { openForm(null, state.scope); });
    $("bk-close").addEventListener("click", closeForm);
    $("bk-cancel").addEventListener("click", closeForm);
    $("bk-viewClose").addEventListener("click", function () { $("bk-viewCard").style.display = "none"; });
    $("bk-refreshPrev").addEventListener("click", function () { frame($("bk-prev"), $("f-bk-html").value); });
    $("f-bk-html").addEventListener("blur", function () { frame($("bk-prev"), $("f-bk-html").value); });

    $("bk-viewEdit").addEventListener("click", function () {
      var id = Number(this.dataset.id);
      var it = state.items.filter(function (x) { return Number(x.id) === id; })[0];
      if (it) openForm(it);
    });

    $("bk-list").addEventListener("click", async function (ev) {
      var btn = ev.target.closest("button[data-act]");
      if (!btn) return;
      var it = state.items[Number(btn.dataset.i)];
      if (!it) return;
      if (btn.dataset.act === "view") { openView(it); return; }
      if (btn.dataset.act === "edit") { openForm(it); return; }
      if (btn.dataset.act === "del") {
        var preview = plain(it.html);
        if (preview.length > 160) preview = preview.slice(0, 160) + "…";
        var ok = window.confirm("هتحذف السؤال ده من " + bankLabel(it.scope) + " (" + it.section + " #" + it.pos + "):\n\n" + preview + "\n\nهيتحفظ في أرشيف الأسئلة قبل الحذف. تحذف؟");
        if (!ok) return;
        btn.disabled = true;
        try {
          var r = await sb.rpc("admin_bank_delete", { p_id: it.id });
          if (r.error) throw r.error;
          toast("اتحذف واتحفظ في الأرشيف");
          await refresh();
        } catch (e) {
          btn.disabled = false;
          note("bk-msg", "مش قادر أحذف: " + (e.message || e), "error");
        }
      }
    });

    $("bk-tpl").addEventListener("click", function () {
      var scope = $("f-bk-scope").value;
      var tpl;
      if (/geography|history|fiqh|hadith|tawheed|tafsir|quran|adab|balagha|mutalaa|inshaa|mirath/.test(scope)) {
        tpl = '<details class="qa"><summary>السؤال هنا؟</summary><div class="qa-a"><b>الإجابة:</b> الإجابة هنا.</div></details>';
      } else {
        tpl = '<article class="qcard" data-type="mcq" data-n="1" data-answer="0">\n' +
          '  <div class="qhead"><span class="qnum">1</span><span class="qtag">اختيار من متعدد</span></div>\n' +
          '  <div class="qtext">نص السؤال هنا؟</div>\n' +
          '  <div class="opts">\n' +
          '    <button type="button" class="opt" data-k="0"><span class="ol">أ</span><span class="ot">الخيار الأول</span></button>\n' +
          '    <button type="button" class="opt" data-k="1"><span class="ol">ب</span><span class="ot">الخيار الثاني</span></button>\n' +
          '    <button type="button" class="opt" data-k="2"><span class="ol">ج</span><span class="ot">الخيار الثالث</span></button>\n' +
          '    <button type="button" class="opt" data-k="3"><span class="ol">د</span><span class="ot">الخيار الرابع</span></button>\n' +
          '  </div>\n' +
          '  <div class="qfoot"><button type="button" class="btn check">تحقق من الإجابة</button><span class="verdict"></span></div>\n' +
          '</article>';
      }
      $("f-bk-html").value = tpl;
      frame($("bk-prev"), tpl);
      note("bk-formMsg", "اتحط قالب جاهز — عدّل النص والخيارات. في قالب الاختيار من متعدد: data-answer=\"0\" يعني الإجابة الصحيحة أول خيار (0..3)، ورقم السؤال في data-n و qnum.", "success");
    });

    $("bk-form").addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var btn = $("bk-save");
      btn.disabled = true;
      note("bk-formMsg", "بنحفظ…");
      var payload = {
        p_id: state.editing ? state.editing.id : null,
        p_scope: $("f-bk-scope").value,
        p_section: $("f-bk-section").value.trim(),
        p_pos: Number($("f-bk-pos").value) || null,
        p_kind: $("f-bk-kind").value,
        p_html: $("f-bk-html").value
      };
      try {
        var r = await sb.rpc("admin_bank_save", payload);
        if (r.error) throw r.error;
        toast(state.editing ? "اتحفظ التعديل" : "اتضاف السؤال");
        note("bk-formMsg", "تم الحفظ. التغيير ظاهر على الموقع الآن.", "success");
        state.scope = payload.p_scope;
        state.section = payload.p_section;
        closeForm();
        await refresh();
      } catch (e) {
        note("bk-formMsg", "مش قادر أحفظ: " + (e.message || e), "error");
      } finally {
        btn.disabled = false;
      }
    });

    $("bk-export").addEventListener("click", async function () {
      var btn = this;
      btn.disabled = true;
      try {
        var r = await sb.rpc("admin_bank_export", { p_scope: state.scope });
        if (r.error) throw r.error;
        var rows = r.data || [];
        var payload = { scope: state.scope, bank: bankLabel(state.scope), exported_at: new Date().toISOString(), count: rows.length, items: rows };
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "bank-" + state.scope + "-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        toast("اتنزّلت نسخة " + arNum(rows.length) + " سؤال");
      } catch (e) {
        note("bk-msg", "مش قادر أصدّر: " + (e.message || e), "error");
      } finally {
        btn.disabled = false;
      }
    });

    refresh();
    return { load: refresh };
  }

  window.mountBanks = mountBanks;
})();
