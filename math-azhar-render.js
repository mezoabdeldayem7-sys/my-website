/* ==========================================================
   قسم «بوكليت أزهر تجريبي ٢٠٢٥/٢٠٢٦»
   بيقرا البيانات من math-azhar-data.js ويرسمها جوه كل فرع
   في math-question-bank.html بعلامة «أزهر» ولون مختلف عن العام.
   لازم يشتغل قبل سكريبت التنقل عشان الأقسام تدخل في قائمة المحتويات.
   ========================================================== */
(function () {
  "use strict";

  var D = window.MATH_AZHAR_2026;
  if (!D || !D.questions || !D.questions.length) return;

  var L = ["أ", "ب", "ج", "د"];
  var BR = {
    algebra: "الجبر",
    geometry: "الهندسة الفراغية",
    calculus: "التفاضل والتكامل",
    statics: "الاستاتيكا",
    dynamics: "الديناميكا"
  };
  var YEAR = "بوكليت أزهر تجريبي ٢٠٢٥/٢٠٢٦";
  var ACCENT = "#2ec4a6";

  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var st = document.createElement("style");
  st.id = "math-azhar-style";
  st.textContent = [
    ".azhar-section{margin-top:26px}",
    ".azhar-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 12px}",
    ".azhar-head h2{margin:0;font-size:19px;color:" + ACCENT + "}",
    ".azhar-badge{display:inline-block;font-size:11.5px;font-weight:800;padding:2px 9px;border-radius:999px;border:1px solid " + ACCENT + ";color:" + ACCENT + ";background:rgba(46,196,166,.12);vertical-align:middle;margin-inline-end:6px}",
    ".azhar-year{font-size:12.5px;color:var(--muted)}",
    "fieldset.azhar-q{border-inline-start:4px solid " + ACCENT + "}",
    "fieldset.azhar-q legend .azhar-badge{font-size:10.5px;padding:1px 7px}",
    ".azhar-note{margin:0 0 14px;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel2);font-size:13px;line-height:1.9;color:var(--muted)}",
    ".azhar-note b{color:" + ACCENT + "}",
    ".azhar-fig{margin:10px 0;padding:8px;border:1px solid var(--line);border-radius:12px;background:#fff;text-align:center}",
    ".azhar-fig img{max-width:100%;max-height:320px;object-fit:contain;display:inline-block}",
    "body.light-mode .azhar-note{background:#eef7f5}"
  ].join("\n");
  document.head.appendChild(st);

  var byBranch = {};
  D.questions.forEach(function (q) {
    (byBranch[q.branch] = byBranch[q.branch] || []).push(q);
  });

  Object.keys(byBranch).forEach(function (br) {
    var host = document.getElementById("branch-" + br);
    if (!host) return;
    var list = byBranch[br];

    var sec = document.createElement("section");
    sec.className = "lesson-section azhar-section";
    sec.id = "azhar-" + br;

    var head = document.createElement("div");
    head.className = "azhar-head";
    head.innerHTML =
      '<span class="azhar-badge">أزهر</span>' +
      '<h2>أسئلة بوكليت أزهر — ' + esc(BR[br] || br) + "</h2>" +
      '<span class="azhar-year">' + esc(YEAR) + " · " + ar(list.length) + " سؤال</span>";
    sec.appendChild(head);

    var note = document.createElement("p");
    note.className = "azhar-note";
    note.innerHTML = "أسئلة من <b>بوكليت أزهر التجريبي ٢٠٢٥/٢٠٢٦</b> (بحتة وتطبيقية). البوكليت مش منشور بإجابات رسمية، فالإجابات هنا محسوبة ومراجَعة سؤال سؤال؛ الأسئلة اللي بياناتها مش واضحة في الأصل مش منشورة هنا.";
    sec.appendChild(note);

    list.forEach(function (q, i) {
      var fs = document.createElement("fieldset");
      fs.className = "question azhar-q";
      fs.id = q.id;

      var lg = document.createElement("legend");
      lg.innerHTML = '<span class="azhar-badge">أزهر</span>' + ar(i + 1) + ". " + esc(q.text);
      fs.appendChild(lg);

      if (q.img) {
        var fig = document.createElement("div");
        fig.className = "official-fig azhar-fig";
        fig.innerHTML = '<img src="' + esc(q.img) + '" alt="شكل السؤال" loading="lazy">';
        fs.appendChild(fig);
      }

      if (q.opts && q.opts.length) {
        var opts = document.createElement("div");
        opts.className = "opts";
        opts.innerHTML = q.opts.map(function (o, k) {
          return "<span>" + esc(L[k] || "") + ") " + esc(o) + "</span>";
        }).join("");
        fs.appendChild(opts);
      }

      var det = document.createElement("details");
      det.className = "sol";
      var sum = document.createElement("summary");
      sum.textContent = q.kind === "essay" ? "شوف الإجابة النموذجية" : "شوف الإجابة";
      det.appendChild(sum);

      var html = "";
      if (q.kind === "essay") {
        html += "<p><b>إجابة نموذجية:</b></p><p>" + esc(q.explain) + "</p>";
      } else {
        var idx = L.indexOf(q.correct);
        var label = idx >= 0 ? L[idx] + ") " + (q.opts[idx] || "") : (q.answerText || q.correct || "");
        html += "<p><b>الإجابة:</b> " + esc(label) + "</p>";
        if (q.explain) html += "<p>" + esc(q.explain) + "</p>";
      }
      html += '<p class="q-src">' + esc(YEAR) + " · " + esc(q.exam) + " · ص " + ar(q.page) + "</p>";
      det.innerHTML += html;
      fs.appendChild(det);
      sec.appendChild(fs);
    });

    host.appendChild(sec);
  });
})();
