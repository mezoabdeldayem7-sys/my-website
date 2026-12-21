/* يضيف أسئلة ميزو (لو موجودة) على اختبارات الأوراق الرسمية قبل ما exam.js يقراها */
(function () {
  "use strict";
  var U = window.MATH_USER_QS;
  var X = window.MATH_OFFICIAL_EXAMS;
  if (!U || !U.questions || !U.questions.length || !X) return;
  var L = ["أ", "ب", "ج", "د"];
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  U.questions.forEach(function (q) {
    var t = X[q.branch];
    if (!t || !q.opts || !q.opts.length) return;
    var ci = L.indexOf(String(q.correct || "").trim());
    if (ci < 0) return;
    var fig = '<div class="q-src-row"><span class="src-badge src-gov">من ميزو</span>' +
      '<span class="src-txt">' + esc(q.source || "أسئلة الأستاذ") + '</span></div>';
    if (q.img) fig += '<div class="official-fig"><img src="' + esc(q.img) + '" alt="شكل السؤال" loading="lazy"></div>';
    t.qs.push({ q: esc(q.text), opts: q.opts.map(esc), correct: ci, explain: esc(q.explain || ""), fig: fig });
    t.minutes = t.qs.length * 2;
  });
})();
