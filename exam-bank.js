/* ==========================================================
 اختبارات من بنوك مذكرة — مذكرة
 بتقرأ أسئلة البنك من قاعدة البيانات بعد التأكد من الفتح
 (نفس قفل البنك)، وبتحوّلها لاختبار بالوقت والتصحيح والمراجعة.
 الصفحة نفسها مفيهاش ولا سؤال — المفتاح هنا هو المفتاح العام بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";

  var cfg = window.EXAM_BANK || {};
  var scope = cfg.scope || "tafsir-question-bank";
  var sections = cfg.sections || null;      /* null = كل الأقسام */
  var ch = cfg.ch || "bank-exam";
  var perQ = cfg.minutesPerQuestion || 1.2;
  var minMinutes = cfg.minMinutes || 10;

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }

  function txt(el) {
    return el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : "";
  }

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* سؤال اختيار من متعدد بصيغة الاختبار السريع (div.qz) */
  function parseQz(html) {
    var d = document.createElement("div");
    d.innerHTML = html;
    var qz = d.querySelector(".qz");
    if (!qz) return null;
    var qp = qz.querySelector(".qz-q");
    if (!qp) return null;
    var q = txt(qp).replace(/^[\u0660-\u06690-9]+\s*[.\-]\s*/, "").trim();
    if (!q) return null;
    var correct = parseInt(qz.getAttribute("data-ok"), 10);
    var opts = [].slice.call(qz.querySelectorAll(".qz-opt")).map(function (b) {
      return txt(b).replace(/^[\u0621-\u064A]\s*[)\-.]\s*/, "").trim();
    });
    if (isNaN(correct) || correct < 0 || opts.length < 2 || opts.length > 4 || correct >= opts.length) return null;
    return { q: esc(q), opts: opts.map(esc), correct: correct, explain: "", src: "" };
  }

  /* سؤال واحد من صف البنك */
  function parseRow(html, kind) {
    if (!html) return null;
    if (html.indexOf('class="qz"') > -1) return parseQz(html);
    var d = document.createElement("div");
    d.innerHTML = html;
    var det = d.querySelector("details.qa");
    if (!det) return null;
    var sum = det.querySelector("summary");
    if (!sum) return null;

    var qNode = sum.cloneNode(true);
    var srcNode = qNode.querySelector("span");
    var src = srcNode ? txt(srcNode) : "";
    if (srcNode) srcNode.remove();
    var q = txt(qNode).replace(/^[\u0660-\u06690-9]+\s*[.\-]\s*/, "").replace(/\s+/g, " ").trim();
    if (!q) return null;

    var ansEl = det.querySelector(".bank-ans");
    var explEl = det.querySelector(".bank-expl");
    var explain = txt(explEl).replace(/^ليه\s*:?\s*/, "").trim();

    var opts = [];
    var correct = -1;
    var ul = det.querySelector("ul.bank-opts");

    if (ul) {
      var lis = [].slice.call(ul.querySelectorAll("li"));
      lis.forEach(function (li, i) {
        if (li.classList.contains("ok")) correct = i;
        var c = li.cloneNode(true);
        var l = c.querySelector(".l");
        if (l) l.remove();
        opts.push(txt(c));
      });
    } else if (ansEl) {
      var a = txt(ansEl).replace(/^الإجابة\s*:?\s*/, "").trim();
      var head = a.slice(0, 12);
      if (/^[✓✔]/.test(head) || /^صحيح/.test(head)) {
        opts = ["صحيح", "خطأ"];
        correct = 0;
      } else if (/^[✗✘×]/.test(head) || /^خطأ/.test(head)) {
        opts = ["صحيح", "خطأ"];
        correct = 1;
      }
      if (!explain && a) explain = a.replace(/^[✓✔✗✘×]\s*/, "").trim();
    }

    if (correct < 0 || opts.length < 2 || opts.length > 4) return null;
    return { q: esc(q), opts: opts.map(esc), correct: correct, explain: esc(explain), src: src };
  }

  function fail(msg) {
    var box = document.getElementById("qlist");
    if (box) box.innerHTML = '<p class="bar-note" style="padding:18px">' + msg + "</p>";
    var bar = document.querySelector(".exambar");
    if (bar) bar.style.display = "none";
  }

  function start(rows) {
    var qs = [];
    rows.forEach(function (r) {
      if (!r || !r.html) return;
      if (sections && sections.indexOf(r.section) === -1) return;
      var q = parseRow(r.html, r.kind);
      if (q) qs.push(q);
    });

    if (!qs.length) {
      fail("الأسئلة مش متاحة دلوقتي. حدّث الصفحة وجرّب تاني.");
      return;
    }

    var minutes = Math.max(minMinutes, Math.round(qs.length * perQ));
    window.EXAM_DATA = { ch: ch, minutes: minutes, qs: qs };

    var countEl = document.getElementById("qcount");
    if (countEl) countEl.textContent = qs.length + " سؤال";
    var timeEl = document.getElementById("qminutes");
    if (timeEl) timeEl.textContent = minutes + " دقيقة";

    var s = document.createElement("script");
    s.src = "exam.js";
    document.body.appendChild(s);
  }

  function run() {
    var sess = readSession();
    if (!sess) { fail("افتح البنك الأول عشان الاختبار يشتغل."); return; }

    fetch(SUPABASE_URL + "/rest/v1/rpc/get_bank_items", {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
        Authorization: "Bearer " + sess.access_token
      },
      body: JSON.stringify({ p_scope: scope })
    }).then(function (res) {
      if (res.status === 401) { location.href = "auth.html"; return null; }
      if (!res.ok) { fail("مش قادر أحمّل الأسئلة دلوقتي. حدّث الصفحة وجرّب تاني."); return null; }
      return res.json();
    }).then(function (rows) {
      if (!rows) return;
      if (!Array.isArray(rows)) { fail("مش قادر أحمّل الأسئلة دلوقتي."); return; }
      start(rows);
    }).catch(function () { fail("مش قادر أحمّل الأسئلة دلوقتي. حدّث الصفحة وجرّب تاني."); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
