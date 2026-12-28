(function () {
  "use strict";
  var D = null;
  var KEY = "examBest_v1";

  /* ---------- تسجيل نتيجة الطالب في قاعدة البيانات ---------- */
  var SB_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SB_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var SESSION_KEY = "mzk.auth.v1";
  var SUBJECT_BY_PREFIX = {
    exam: "الفيزياء", chemistry: "الكيمياء", biology: "الأحياء", geology: "الجيولوجيا",
    math: "الرياضيات", statistics: "الإحصاء", geography: "الجغرافيا", history: "التاريخ",
    english: "الإنجليزية", french: "الفرنسية", arabic: "اللغة العربية", aam: "اللغة العربية (عام)",
    nahw: "النحو", sarf: "الصرف", balagha: "البلاغة", adab: "الأدب", inshaa: "الإنشاء",
    mutalaa: "المطالعة", nusus: "النصوص", tafsir: "التفسير", quran: "القرآن الكريم", fiqh: "الفقه",
    hadith: "الحديث", tawheed: "التوحيد", mirath: "الميراث"
  };

  function examPageCode() {
    return (location.pathname.split("/").pop() || "").replace(/\.html?$/i, "");
  }
  function examSubject(code) {
    var prefix = String(code).split("-")[0];
    return SUBJECT_BY_PREFIX[prefix] || prefix;
  }
  function saveAttempt(score, total, used) {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      var s = raw ? JSON.parse(raw) : null;
      if (!s || !s.access_token) return;
      var code = examPageCode();
      var title = (document.title || "").split("|")[0].trim();
      fetch(SB_URL + "/rest/v1/rpc/log_exam_attempt", {
        method: "POST",
        headers: {
          "apikey": SB_KEY,
          "Authorization": "Bearer " + s.access_token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          p_code: code,
          p_title: title,
          p_subject: examSubject(code),
          p_chapter: D.ch == null ? "" : String(D.ch),
          p_score: score,
          p_total: total,
          p_used: used
        })
      }).catch(function () {});
    } catch (e) {}
  }
  function boot(data) {
  D = data;
  var qs = D.qs;
  var n = qs.length;
  var isQa = function (q) { return !q.opts || !q.opts.length; };
  var mcqN = 0;
  for (var _i = 0; _i < n; _i++) if (!isQa(qs[_i])) mcqN++;
  var essayN = n - mcqN;
  var answers = new Array(n).fill(null);
  var done = false;
  var submitted = false;
  var remaining = D.minutes * 60;
  var timerId = null;
  var startedAt = Date.now();
  var filter = "all";
  var lastScore = null;

  var UI = {
    ar: {
      time: "الوقت", answered: "جاوبت", of: "من", submit: "سلّم الاختبار",
      notAll: "فيه أسئلة لسه من غير إجابة. اضغط تاني لو عايز تسلّم زي ما هو.",
      timeUp: "الوقت خلص، الاختبار اتسلّم لوحده.",
      result: "نتيجتك", correctOf: "سؤال صح", usedTime: "الوقت المستغرق",
      best: "أفضل نتيجة ليك في الباب ده", firstTime: "دي أول محاولة ليك في الباب ده.",
      newBest: "دي أحسن نتيجة ليك في الباب ده لحد دلوقتي.",
      review: "مراجعة الأسئلة", all: "كل الأسئلة", wrongOnly: "الأخطاء بس",
      your: "إجابتك", correct: "الإجابة الصح", noAnswer: "مكتبتش إجابة",
      explain: "التوضيح", retry: "إعادة المحاولة", back: "كل الاختبارات",
      qaShow: "شوف الإجابة النموذجية", qaHide: "إخفاء الإجابة", qaLabel: "الإجابة النموذجية",
      qaNone: "الإجابة النموذجية غير متاحة", qaBadge: "سؤال مقالي", qaOf: "سؤال مقالي",
      msgs: ["ابدأ بمذاكرة الباب تاني، وبعدها ارجع للاختبار.", "محتاج مراجعة للباب ده، راجع الأخطاء تحت.", "كويس، بس لسه فيه أخطاء تراجعها.", "ممتاز، الباب ده بقى في جيبك."]
    },
    en: {
      time: "Time", answered: "Answered", of: "of", submit: "Submit exam",
      notAll: "Some questions are still unanswered. Press again to submit anyway.",
      timeUp: "Time is up. The exam was submitted automatically.",
      result: "Your score", correctOf: "correct", usedTime: "Time used",
      best: "Your best score on this chapter", firstTime: "This is your first attempt on this chapter.",
      newBest: "This is your best score on this chapter so far.",
      review: "Answer review", all: "All questions", wrongOnly: "Mistakes only",
      your: "Your answer", correct: "Correct answer", noAnswer: "No answer",
      explain: "Explanation", retry: "Try again", back: "All exams",
      qaShow: "Show model answer", qaHide: "Hide answer", qaLabel: "Model answer",
      qaNone: "Model answer not available", qaBadge: "Written question", qaOf: "written questions",
      msgs: ["Review the chapter again, then come back to the exam.", "This chapter needs another pass, check the mistakes below.", "Good, but there are still mistakes to review.", "Excellent, you have this chapter down."]
    }
  };

  function lang() { return (window.getSiteLang ? window.getSiteLang() : "ar") === "en" ? "en" : "ar"; }
  function t(k) { return UI[lang()][k]; }
  function text(html) {
    var d = document.createElement("div");
    d.innerHTML = html || "";
    return (d.textContent || "").replace(/\s+/g, " ").trim();
  }
  function el(id) { return document.getElementById(id); }
  function pad(x) { return (x < 10 ? "0" : "") + x; }
  function fmt(sec) {
    sec = Math.max(0, sec);
    return pad(Math.floor(sec / 60)) + ":" + pad(sec % 60);
  }

  function readBest() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeBest(obj) {
    try { localStorage.setItem(KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function renderQuestions() {
    var box = el("qlist");
    var html = "";
    for (var i = 0; i < n; i++) {
      var q = qs[i];
      html += '<article class="qcard" id="q' + i + '"><div class="qhead"><span class="qnum">' + (i + 1) + "</span>";
      html += '<div class="qtext">' + q.q + "</div></div>";
      if (q.fig) html += q.fig;
      if (isQa(q)) {
        html += '<div class="opts"><button type="button" class="opt qa-btn" data-qa="' + i + '"><span class="ol">؟</span><span class="ot">' + t("qaShow") + "</span></button></div>";
        html += '<div class="explain qa-ans" id="qaAns' + i + '" hidden>' + (q.model ? "<b>" + t("qaLabel") + ":</b> " + q.model : t("qaNone")) + "</div>";
      } else {
        html += '<div class="opts">';
        for (var j = 0; j < q.opts.length; j++) {
          html += '<button type="button" class="opt" data-q="' + i + '" data-o="' + j + '"><span class="ol">' + "أبجد"[j] + '</span><span class="ot">' + q.opts[j] + "</span></button>";
        }
        html += "</div>";
      }
      html += "</article>";
    }
    box.innerHTML = html;
    box.addEventListener("click", function (e) {
      var qb = e.target.closest(".qa-btn");
      if (qb) {
        var qi0 = qb.getAttribute("data-qa");
        var ansEl = el("qaAns" + qi0);
        if (ansEl) {
          var show = ansEl.hidden;
          ansEl.hidden = !show;
          qb.querySelector(".ot").textContent = show ? t("qaHide") : t("qaShow");
        }
        return;
      }
      var b = e.target.closest(".opt");
      if (!b || done) return;
      var qi = +b.getAttribute("data-q"), oi = +b.getAttribute("data-o");
      answers[qi] = oi;
      var card = el("q" + qi);
      card.querySelectorAll(".opt").forEach(function (o) { o.classList.remove("sel"); });
      b.classList.add("sel");
      updateBar();
    });
  }

  function updateBar() {
    var answered = 0;
    for (var i = 0; i < n; i++) if (!isQa(qs[i]) && answers[i] !== null) answered++;
    el("barTimer").textContent = fmt(remaining);
    el("barTimer").classList.toggle("warn", remaining <= 60 && !done);
    var note = "";
    if (mcqN > 0) {
      note = t("answered") + " <b>" + answered + "</b> " + t("of") + " <b>" + mcqN + "</b>";
      if (essayN > 0) note += " · " + essayN + " " + t("qaOf");
    } else {
      note = "<b>" + essayN + "</b> " + t("qaOf");
    }
    el("barNote").innerHTML = note;
  }

  function tick() {
    if (done) return;
    remaining--;
    if (remaining <= 0) { remaining = 0; updateBar(); finish(true); return; }
    updateBar();
  }

  function grade() {
    var score = 0;
    for (var i = 0; i < n; i++) if (!isQa(qs[i]) && answers[i] === qs[i].correct) score++;
    return score;
  }

  function finish(auto) {
    if (done) return;
    done = true;
    clearInterval(timerId);
    var score = grade();
    var pct = mcqN ? Math.round((score / mcqN) * 100) : 0;
    var used = Math.min(D.minutes * 60, Math.round((Date.now() - startedAt) / 1000));
    lastScore = { score: score, pct: pct, used: used };
    if (mcqN > 0) saveAttempt(score, mcqN, used);

    var best = readBest();
    var prev = best[D.ch] || null;
    var isNew = mcqN > 0 && (!prev || pct > prev.pct || (pct === prev.pct && used < prev.used));
    if (isNew) {
      best[D.ch] = { score: score, total: mcqN, pct: pct, used: used, at: new Date().toISOString() };
      writeBest(best);
    }

    el("qlist").querySelectorAll(".opt").forEach(function (o) { o.disabled = true; });
    el("submitBtn").disabled = true;
    el("barTimer").textContent = fmt(remaining);

    var tier = pct >= 90 ? 3 : pct >= 75 ? 2 : pct >= 50 ? 1 : 0;
    var res = el("result");
    res.hidden = false;
    res.innerHTML =
      "<h2>" + t("result") + "</h2>" +
      (mcqN > 0 ? '<div class="score-row"><span class="score-big">' + pct + '%</span>' +
      '<span class="score-sub">' + score + " " + t("of") + " " + mcqN + " " + t("correctOf") + "</span></div>" +
      "<p>" + t("msgs")[tier] + "</p>" : "") +
      (essayN > 0 ? '<p class="best-line">' + essayN + " " + t("qaOf") + " — " + t("qaLabel") + " " + (lang() === "en" ? "below in the review." : "تحت في المراجعة.") + "</p>" : "") +
      '<p class="best-line">' + (auto ? t("timeUp") + " " : "") +
      t("usedTime") + ": " + fmt(used) +
      (mcqN > 0 ? " · " + (prev ? (isNew ? t("newBest") : t("best") + ": " + prev.pct + "%") : t("firstTime")) : "") + "</p>";

    el("reviewWrap").hidden = false;
    renderReview();
    el("result").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderReview() {
    var box = el("reviewList");
    var html = "";
    for (var i = 0; i < n; i++) {
      var q = qs[i];
      if (isQa(q)) {
        if (filter === "wrong") continue;
        html += '<div class="rvcard"><div class="rvtop">' +
          '<span class="badge">؟</span>' +
          "<span dir=\"ltr\">" + (i + 1) + " / " + n + "</span></div>" +
          '<div class="qtext">' + q.q + "</div>";
        if (q.fig) html += q.fig;
        html += '<div class="explain qa-ans">' + (q.model ? "<b>" + t("qaLabel") + ":</b> " + q.model : t("qaNone")) + "</div>";
        if (q.explain) html += '<div class="explain"><b>' + t("explain") + ":</b> " + q.explain + "</div>";
        html += "</div>";
        continue;
      }
      var ok = answers[i] === q.correct;
      if (filter === "wrong" && ok) continue;
      html += '<div class="rvcard ' + (ok ? "ok" : "no") + '"><div class="rvtop">' +
        '<span class="badge ' + (ok ? "ok" : "no") + '">' + (ok ? "✓" : "✗") + "</span>" +
        "<span dir=\"ltr\">" + (i + 1) + " / " + n + "</span></div>" +
        '<div class="qtext">' + q.q + "</div>";
      if (q.fig) html += q.fig;
      html += '<div class="opts">';
      for (var j = 0; j < q.opts.length; j++) {
        var cls = "opt";
        if (j === q.correct) cls += " right";
        else if (answers[i] === j) cls += " wrong";
        html += '<div class="' + cls + '"><span class="ol">' + "أبجد"[j] + '</span><span class="ot">' + q.opts[j] + "</span></div>";
      }
      html += "</div>";
      if (!ok) {
        html += '<div class="ansline your"><b>' + t("your") + ":</b> " +
          (answers[i] === null ? t("noAnswer") : text(q.opts[answers[i]])) + "</div>" +
          '<div class="ansline correct"><b>' + t("correct") + ":</b> " + text(q.opts[q.correct]) + "</div>";
      }
      if (q.explain) html += '<div class="explain"><b>' + t("explain") + ":</b> " + q.explain + "</div>";
      html += "</div>";
    }
    if (!html) html = '<p class="bar-note">' + (lang() === "en" ? "No mistakes. Well done." : "مفيش أخطاء، تمام.") + "</p>";
    box.innerHTML = html;
  }

  function wire() {
    el("submitBtn").addEventListener("click", function () {
      if (done) return;
      if (submitted) { finish(false); return; }
      var missing = 0;
      for (var i = 0; i < n; i++) if (!isQa(qs[i]) && answers[i] === null) missing++;
      if (missing > 0) {
        submitted = true;
        el("barNote").innerHTML = "<b>" + t("notAll") + "</b>";
        return;
      }
      finish(false);
    });
    el("retryBtn").addEventListener("click", function () { location.reload(); });
    document.querySelectorAll(".filter-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        filter = b.getAttribute("data-filter");
        document.querySelectorAll(".filter-btn").forEach(function (x) { x.classList.toggle("active", x === b); });
        renderReview();
      });
    });
    window.addEventListener("site:lang", function () {
      if (done) { el("reviewWrap").hidden = false; renderReview(); }
      updateBar();
    });
    window.addEventListener("resize", setBarTop);
  }

  function setBarTop() {
    var tb = document.querySelector(".topbar");
    if (tb) document.documentElement.style.setProperty("--topbar-h", tb.offsetHeight + "px");
  }

  renderQuestions();
  updateBar();
  setBarTop();
  wire();
  timerId = setInterval(tick, 1000);
  window.addEventListener("beforeunload", function () { clearInterval(timerId); });
  }

  /* ---------- تحميل الاختبار من قاعدة البيانات (بدل window.EXAM_DATA) ---------- */
  function loadExamFromDb() {
    return new Promise(function (resolve) {
      var raw = null;
      try { raw = localStorage.getItem(SESSION_KEY); } catch (e) {}
      var s = raw ? JSON.parse(raw) : null;
      if (!s || !s.access_token) { resolve(null); return; }
      var gate = window.__MZK_LOCK_STATE__;
      Promise.resolve(gate).catch(function () { return null; }).then(function (st) {
        if (st && st.locked && !st.sub) { resolve(null); return; }
        var code = examPageCode();
        fetch(SB_URL + "/rest/v1/rpc/get_bank_items", {
          method: "POST",
          headers: { "apikey": SB_KEY, "Authorization": "Bearer " + s.access_token, "Content-Type": "application/json" },
          body: JSON.stringify({ p_scope: "exams" })
        }).then(function (r) { return r.text(); }).then(function (txt) {
          var rows = null;
          try { rows = JSON.parse(txt); } catch (e) { rows = null; }
          if (!Array.isArray(rows)) { resolve(null); return; }
          for (var i = 0; i < rows.length; i++) {
            if (rows[i] && rows[i].section === code && rows[i].html) {
              try { resolve(JSON.parse(rows[i].html)); return; } catch (e) { resolve(null); return; }
            }
          }
          resolve(null);
        }).catch(function () { resolve(null); });
      });
    });
  }

  function examError() {
    var host = document.querySelector("main") || document.body;
    if (!host) return;
    var d = document.createElement("div");
    d.style.cssText = "max-width:640px;margin:40px auto;padding:18px 20px;border:1px solid #d9c48a;border-radius:14px;background:#fffdf6;color:#3a2f14;font-family:inherit;line-height:1.9;text-align:center";
    d.innerHTML = "<b>الاختبار مش متاح دلوقتي</b><br>اتأكد إنك مسجل دخول وفاتح الاشتراك، وبعدين حدّث الصفحة.";
    host.appendChild(d);
  }

  var D0 = window.EXAM_DATA;
  if (D0 && D0.qs) {
    boot(D0);
  } else {
    loadExamFromDb().then(function (D) {
      if (D && D.qs) boot(D); else examError();
    });
  }
})();
