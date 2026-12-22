/* ==========================================================
   قسم «أوراق الامتحانات الرسمية ٢٠٢٢/٢٠٢٣ — دور أول»
   بيقرا البيانات من math-official-data.js ويرسمها جوه كل فرع
   في math-question-bank.html بنفس شكل كروت الأسئلة الموجود.
   بيشتغل قبل سكريبت التنقل عشان الأقسام تدخل في قائمة المحتويات.
   ========================================================== */
(function () {
  "use strict";

  var D = window.MATH_OFFICIAL_2022;
  if (!D || !D.questions || !D.questions.length) return;

  var L = ["أ", "ب", "ج", "د"];

  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function det(m) {
    var rows = m.split(";");
    var out = '<span class="det" dir="ltr"><span class="det-grid">';
    rows.forEach(function (row) {
      out += '<span class="det-row">';
      row.split(",").forEach(function (c) { out += '<span class="det-c">' + esc(c.trim()) + "</span>"; });
      out += "</span>";
    });
    return out + "</span></span>";
  }
  var LRM = "\u200e";
  var RE_NUM = /[0-9\u0660-\u0669\u06f0-\u06f9]+(?:[.,\u066b\u066c][0-9\u0660-\u0669\u06f0-\u06f9]+)*/g;
  var RE_AR = /[\u0621-\u0652\u0671-\u06d3\u0640\u0300-\u036f]+/g;

  /* علامات اتجاه غير مرئية (LRM): الأرقام الهندية (AN) والحروف العربية
     جوه سياق LTR بتترتب من اليمين للشمال، فبتحتاج تثبيت ترتيب لكل مقطع. */
  function lrm(s) {
    s = s.replace(RE_NUM, function (m) { return LRM + m + LRM; });
    s = s.replace(RE_AR, function (m) { return LRM + m + LRM; });
    return s;
  }

  /* كل تعبير بين ⟦ ⟧ بيتحوّل لعنصر واحد معزول LTR بالنص زي ما هو */
  function expr(raw) {
    var t = String(raw), re = /\[\[([^\]]+)\]\]/g, h = "", last = 0, m;
    while ((m = re.exec(t))) {
      h += esc(t.slice(last, m.index)) + det(m[1]);
      last = re.lastIndex;
    }
    h += esc(t.slice(last));
    h = h.replace(/\^\(([^)]{1,26})\)/g, "<sup>$1</sup>").replace(/\^([^\s<]{1,4})/g, "<sup>$1</sup>");
    return '<span class="mx" dir="ltr" style="unicode-bidi:isolate;white-space:nowrap">' + lrm(h) + "</span>";
  }

  function plain(s) {
    return esc(s).replace(/\[\[([^\]]+)\]\]/g, function (_, m) { return det(m); });
  }

  function fmt(text) {
    var raw = String(text == null ? "" : text);
    var re = /\u27e6([\s\S]*?)\u27e7/g, out = "", last = 0, m;
    while ((m = re.exec(raw))) {
      out += plain(raw.slice(last, m.index)) + expr(m[1]);
      last = re.lastIndex;
    }
    return out + plain(raw.slice(last));
  }

  var st = document.createElement("style");
  st.id = "math-official-style";
  st.textContent = [
    ".official-note{margin:0 0 14px;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);font-size:13.5px;line-height:1.9;color:var(--muted)}",
    ".official-note b{color:var(--gold2)}",
    ".q-flag-row{display:block;margin:2px 0 6px;padding-inline-start:2px}\n    "+
    ".q-flag{display:inline-block;margin-inline-start:0;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:999px;border:1px solid #a33;color:#e07a7a;background:rgba(170,51,51,.12);vertical-align:middle}",
    ".official-q{min-width:0}",
    ".official-q legend{display:block;width:auto;max-width:100%;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere}",
    ".official-q legend .mx{max-width:100%}",
    ".official-fig{margin:10px 0;padding:8px;border:1px solid var(--line);border-radius:12px;background:#fff;text-align:center}",
    ".official-fig img{max-width:100%;max-height:300px;object-fit:contain;display:inline-block}",
    ".official-src{margin-top:6px;font-size:12px;opacity:.7}",
    ".official-opts{display:grid;grid-template-columns:1fr;gap:9px;margin:12px 0 2px}",
    ".official-opts .official-opt{display:flex;align-items:flex-start;gap:10px;background:#0e141e;border:1px solid #202b3b;border-radius:10px;padding:10px 13px;font-size:16.5px;line-height:1.85;color:#e3e9f3}",
    ".official-opts .opt-k{flex:0 0 auto;min-width:24px;font-weight:700;color:var(--gold2,#e2b857)}",
    ".official-opts .opt-t{flex:1 1 auto;white-space:normal;overflow-wrap:anywhere}",
    ".official-opts sup{font-size:.72em;line-height:0}",
    "@media(max-width:560px){.official-opts .official-opt{font-size:17px;padding:11px 13px;gap:8px}.official-opts{gap:10px}}",
    ".official-q .det{margin:2px 4px}",
    ".official-q .det-c{font-size:1em;min-width:22px}",
    "@media(max-width:560px){.official-q .det{display:flex;width:max-content;margin:10px auto;font-size:16px;padding:3px 10px}.official-q .det-c{min-width:26px}}",
,
    ".det table{border-collapse:collapse;margin:0;direction:ltr;border-inline:2px solid currentColor;width:auto;table-layout:auto}",
    ".det td{padding:1px 6px;text-align:center;font-size:13px;line-height:1.45;direction:ltr;white-space:nowrap;width:1%}",
    ".det{display:inline-flex;vertical-align:middle;margin:0 4px;direction:ltr;unicode-bidi:isolate;border-inline:2px solid currentColor;padding:1px 5px}",
    ".det-grid{display:inline-flex;flex-direction:column}",
    ".det-row{display:flex}",
    ".det-c{padding:0 6px;text-align:center;font-size:13px;line-height:1.5;min-width:16px;white-space:nowrap}"
  ].join("");
  (document.head || document.documentElement).appendChild(st);

  var byBranch = {};
  D.questions.forEach(function (q) {
    (byBranch[q.branch] = byBranch[q.branch] || []).push(q);
  });

  function card(q, idx) {
    var h = [];
    h.push('<fieldset class="question official-q">');
    h.push("<legend>" + ar(idx) + ". " + fmt(q.text) + "</legend>");
    if (q.review) h.push('<div class="q-flag-row"><span class="q-flag">محتاج مراجعة</span></div>');
    if (q.img) {
      h.push('<div class="official-fig"><img src="' + esc(q.img) + '" alt="شكل السؤال" loading="lazy"></div>');
    }
    if (q.opts && q.opts.length) {
      h.push('<div class="official-opts">');
      q.opts.forEach(function (o, i) {
        h.push('<span class="official-opt"><b class="opt-k">' + L[i] + ")</b>" +
          '<span class="opt-t">' + (o ? fmt(o) : "—") + "</span></span>");
      });
      h.push("</div>");
    }
    h.push('<details class="sol"><summary>شوف الإجابة</summary>');
    if (q.opts && q.opts.length) {
      h.push("<p><b>الإجابة الرسمية:</b> " + esc(q.correct) + ") " + fmt(q.answerText) + "</p>");
    } else if (q.answerText) {
      h.push("<p><b>الإجابة النموذجية:</b> " + fmt(q.answerText) + "</p>");
    } else if (!q.explain) {
      h.push("<p><b>سؤال مقالي</b> — الإجابة في ورقة الإجابة المخصصة.</p>");
    }
    if (q.explain) h.push("<p>" + fmt(q.explain) + "</p>");
    h.push('<p class="official-src">' + esc(q.paper) + " · النموذج (" + esc(q.model) + ") · مفتاح الوزارة " + esc(q.keyPage) + "</p>");
    h.push("</details></fieldset>");
    return h.join("");
  }

  Object.keys(byBranch).forEach(function (b) {
    var wrap = document.getElementById("branch-" + b);
    if (!wrap) return;
    if (document.getElementById(b + "-official")) return;
    var qs = byBranch[b];
    var sec = document.createElement("section");
    sec.className = "lesson-section official-section";
    sec.id = b + "-official";
    var html = [];
    html.push('<div class="section-heading"><span class="section-number">★</span>' +
      '<h2 class="section-title">أوراق الامتحانات الرسمية ٢٠٢٢/٢٠٢٣ — دور أول</h2></div>');
    html.push('<p class="official-note">' + ar(qs.length) + " سؤالًا من ورقة وزارة التربية والتعليم الرسمية (النموذج أ) بترتيبها في الورقة. " +
      "الإجابة من <b>مفتاح الوزارة الرسمي</b>، والنص منسوخ من الورقة نفسها. الأسئلة اللي عليها «محتاج مراجعة» فيها اختلاف بين الورقة والمفتاح واتحفظت زي ما هي.</p>");
    qs.forEach(function (q, i) { html.push(card(q, i + 1)); });
    sec.innerHTML = html.join("");
    wrap.insertBefore(sec, wrap.firstChild);
  });

  /* تحديث عدّادات الفروع والإجمالي — بيتكرر بعد ما كل الأسئلة (الرسمية والأزهر) تترسم */
  function recount() {
    var total = 0;
    [].slice.call(document.querySelectorAll(".branch")).forEach(function (br) {
      var n = br.querySelectorAll("fieldset.question").length;
      total += n;
      var tab = document.querySelector('.branch-tab[data-target="' + br.dataset.branch + '"] .tab-count');
      if (tab) tab.textContent = ar(n);
    });
    [].slice.call(document.querySelectorAll(".hero-meta .meta-chip")).forEach(function (c) {
      if (/سؤالًا/.test(c.textContent) && total) c.textContent = ar(total) + " سؤالًا";
    });
  }
  recount();
  setTimeout(recount, 0);
  setTimeout(recount, 400);
  window.addEventListener("load", recount);
})();
