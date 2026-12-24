/* ==========================================================
   امتحانات الرياضيات الرسمية — الأسئلة بتيجي من قاعدة البيانات
   الصفحة نفسها مفيهاش ولا سؤال. الأسئلة بتتحمّل من bank_items
   عن طريق get_bank_items، وده بيشتغل للطالب اللي فتح الامتحان بس
   (نفس قفل بنوك الأسئلة، على نطاق math-official-exams).
   المفتاح اللي هنا هو المفتاح العام (publishable) بس.
   ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var SCOPE = "math-official-exams";

  var el = document.currentScript || document.querySelector('script[src*="math-official-exams-live.js"]');
  var branch = (el && el.getAttribute("data-branch")) || "all";
  var ch = (el && el.getAttribute("data-ch")) || ("math-official-" + branch);
  var minutes = parseInt((el && el.getAttribute("data-minutes")) || "30", 10) || 30;

  var started = false;

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }

  function fail(msg) {
    var box = document.getElementById("qlist");
    if (box) box.innerHTML = '<p class="bar-note" style="padding:18px">' + msg + "</p>";
    var bar = document.querySelector(".exambar");
    if (bar) bar.style.display = "none";
  }

  function start(qs) {
    if (started) return;
    started = true;
    if (!qs.length) { fail("الأسئلة مش متاحة دلوقتي. حدّث الصفحة وجرّب تاني."); return; }
    window.EXAM_DATA = { ch: ch, minutes: minutes, qs: qs };
    var c = document.getElementById("qcount");
    if (c) c.textContent = qs.length + " سؤال";
    var m = document.getElementById("qminutes");
    if (m) m.textContent = minutes + " دقيقة";
    var s = document.createElement("script");
    s.src = "exam.js";
    document.body.appendChild(s);
  }

  function run() {
    var s = readSession();
    if (!s) return;                       /* الحارس بيودّيه لتسجيل الدخول */

    var state = window.__MZK_LOCK_STATE__ || null;
    var ready = state ? Promise.resolve(state) : Promise.resolve({ locked: false });

    ready.then(function (st) {
      if (st && st.locked) return;        /* القفل ظاهر بالفعل، مفيش أسئلة تتحمّل */

      fetch(SUPABASE_URL + "/rest/v1/rpc/get_bank_items", {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json",
          Authorization: "Bearer " + s.access_token
        },
        body: JSON.stringify({ p_scope: SCOPE })
      }).then(function (res) {
        if (res.status === 401) { location.href = "auth.html"; return null; }
        if (!res.ok) return null;
        return res.text();
      }, function () { return null; }).then(function (text) {
        if (text == null) { fail("مش قادر أحمّل الأسئلة دلوقتي. حدّث الصفحة وجرّب تاني."); return; }
        var rows = null;
        try { rows = JSON.parse(text); } catch (e) { rows = null; }
        if (!Array.isArray(rows)) { fail("مش قادر أحمّل الأسئلة دلوقتي. حدّث الصفحة وجرّب تاني."); return; }
        var mine = rows.filter(function (r) { return r && r.section === branch && r.html; });
        mine.sort(function (a, b) { return (Number(a.pos) || 0) - (Number(b.pos) || 0); });
        var qs = [];
        mine.forEach(function (r) {
          var q = null;
          try { q = JSON.parse(r.html); } catch (e) { q = null; }
          if (q) qs.push(q);
        });
        start(qs);
      });
    }, function () { fail("مش قادر أحمّل الأسئلة دلوقتي. حدّث الصفحة وجرّب تاني."); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
