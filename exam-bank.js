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
  var pick = cfg.pick || 0;                 /* عدد الأسئلة في المحاولة (0 = كل الأسئلة) */
  var picksBySection = cfg.picksBySection || null;
  var bankPage = cfg.page || "";            /* بنك ثابت (صفحة HTML) بدل قاعدة البيانات */
  var branches = cfg.branches || null;      /* فروع البنك الثابت */
  var perBranch = cfg.perBranch || 0;
  var allowEssay = !!cfg.essay;            /* الأسئلة المقالية تتحسب في الاختبار */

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

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function stripNum(s) {
    return String(s || "").replace(/^[\u0660-\u06690-9]+\s*[.\-]\s*/, "").trim();
  }

  /* سؤال اختيار من متعدد بصيغة الاختبار السريع (div.qz) */
  function parseQz(html) {
    var d = document.createElement("div");
    d.innerHTML = html;
    var qz = d.querySelector(".qz");
    if (!qz) return null;
    var qp = qz.querySelector(".qz-q");
    if (!qp) return null;
    var q = stripNum(txt(qp));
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
    var qHtml = stripNum(String(qNode.innerHTML || ""));
    var qText = stripNum(txt(qNode).replace(/\s+/g, " "));

    var ansEl = det.querySelector(".bank-ans");
    var ansText = txt(ansEl).replace(/^الإجابة\s*:?\s*/, "").trim();

    /* اختيار من متعدد مكتوب جوه نص السؤال: «أ) … · ب) … · ج) …» */
    var marks = [], re = /(?:^|[\s·])([أ-د])\s*\)\s*/g, m;
    while ((m = re.exec(qText))) marks.push({ i: m.index, letter: m[1], end: re.lastIndex });
    if (marks.length >= 2 && marks.length <= 4 &&
        marks.map(function (x) { return x.letter; }).join("") === "أبجد".slice(0, marks.length)) {
      var opts = marks.map(function (mk, k) {
        var e = (k + 1 < marks.length) ? marks[k + 1].i : qText.length;
        return qText.slice(mk.end, e).replace(/^[\s·—]+/, "").replace(/[\s·—]+$/, "").trim();
      });
      var correct = -1;
      var lm = /^([أ-د])\s*\)/.exec(ansText);
      if (lm) correct = marks.map(function (x) { return x.letter; }).indexOf(lm[1]);
      if (correct < 0) {
        var body = ansText.replace(/^[^)]*\)\s*/, "").trim();
        for (var k2 = 0; k2 < opts.length; k2++) {
          if (body && opts[k2] && body.indexOf(opts[k2]) === 0) { correct = k2; break; }
        }
      }
      if (correct >= 0) {
        var qOnly = qText.slice(0, marks[0].i).replace(/[\s·—]+$/, "").trim();
        var explain = ansText.replace(/^[أ-د]\s*\)\s*/, "").trim();
        return { q: esc(qOnly), opts: opts.map(esc), correct: correct, explain: esc(explain), src: src };
      }
      return null; /* سؤال بايظ: الإجابة مش من ضمن الاختيارات */
    }

    /* سؤال مقالي: بيتعرض وبعده الإجابة النموذجية */
    var model = "";
    if (ansEl) {
      var clone = ansEl.cloneNode(true);
      var b = clone.querySelector("b");
      if (b && /الإجابة/.test(txt(b))) b.remove();
      model = String(clone.innerHTML || "").trim();
    }
    model = model.replace(/^\s*(?:<b>\s*)?الإجابة\s*:?\s*(?:<\/b>)?\s*/, "");
    var srcEl = det.querySelector(".q-src");
    var srcText = srcEl ? txt(srcEl) : "";
    if (srcText) model += '<div class="q-src" style="margin-top:6px;font-size:12.5px;color:var(--muted)">' + esc(srcText) + "</div>";
    if (!qText || !model) return null;
    if (!allowEssay) return null;          /* الصفحات اللي مش مفعّلة فيها المقالي تفضل زي ما هي */
    return { q: qHtml || esc(qText), opts: [], model: model, explain: "", src: src };
  }

  function fail(msg) {
    var box = document.getElementById("qlist");
    if (box) box.innerHTML = '<p class="bar-note" style="padding:18px">' + msg + "</p>";
    var bar = document.querySelector(".exambar");
    if (bar) bar.style.display = "none";
  }

  function pickN(list, n) {
    if (!(n > 0) || list.length <= n) return list;
    return shuffle(list.slice(0)).slice(0, n);
  }

  function startQs(qs) {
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

  function start(rows) {
    var pool = [];
    rows.forEach(function (r) {
      if (!r || !r.html) return;
      if (sections && sections.indexOf(r.section) === -1) return;
      var q = parseRow(r.html, r.kind);
      if (q) { q.qSection = r.section; pool.push(q); }
    });

    var qs = pool;
    if (picksBySection) {
      qs = [];
      Object.keys(picksBySection).forEach(function (sec) {
        var inSec = pool.filter(function (q) { return q.qSection === sec; });
        qs = qs.concat(pickN(inSec, picksBySection[sec]));
      });
      qs = shuffle(qs);
    } else {
      qs = pickN(pool, pick);
    }
    qs.forEach(function (q) { delete q.qSection; });
    startQs(qs);
  }

  /* ---------- بنك ثابت (صفحة HTML فيها الأسئلة) ---------- */
  function loadBankPage() {
    return fetch(bankPage, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("page");
      return r.text();
    }).then(function (html) {
      var d = document.createElement("div");
      d.innerHTML = html;
      var groups = [];
      if (branches && branches.length) {
        branches.forEach(function (b) {
          var box = d.querySelector('[data-branch="' + b + '"]');
          if (box) groups.push(box);
        });
      } else {
        groups.push(d);
      }
      var out = [];
      groups.forEach(function (box) {
        out = out.concat(parseQuestionsFrom(box));
      });
      return out;
    });
  }

  function parseQuestionsFrom(box) {
    var list = [];
    [].slice.call(box.querySelectorAll("fieldset.question")).forEach(function (fs) {
      var lg = fs.querySelector("legend");
      if (!lg) return;
      var qHtml = stripNum(String(lg.innerHTML || ""));
      var sol = fs.querySelector("details.sol");
      var pEl = sol ? sol.querySelector("p") : null;
      var model = pEl ? String(pEl.innerHTML || "").trim() : (sol ? esc(txt(sol)) : "");
      if (!qHtml || !model) return;
      list.push({ q: qHtml, opts: [], model: model, explain: "", src: "" });
    });
    return pickN(list, perBranch);
  }

  /* البنوك اللي أسئلتها مش في الصفحة (زي بنك الرياضيات): بنجيبها من get_bank_items */
  function loadBankScope(scope) {
    var sess = readSession();
    if (!sess) return Promise.reject(new Error("no session"));
    return fetch(SUPABASE_URL + "/rest/v1/rpc/get_bank_items", {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
        Authorization: "Bearer " + sess.access_token
      },
      body: JSON.stringify({ p_scope: scope })
    }).then(function (res) {
      if (!res.ok) throw new Error("rpc " + res.status);
      return res.json();
    }).then(function (rows) {
      var byBranch = {};
      (rows || []).forEach(function (r) {
        if (!r || !r.html) return;
        var sec = String(r.section || "");
        if (sec.indexOf("static-") !== 0) return;
        var b = sec.slice(7);
        byBranch[b] = (byBranch[b] || "") + r.html;
      });
      var keys = (branches && branches.length) ? branches : Object.keys(byBranch);
      var host = document.createElement("div");
      var out = [];
      keys.forEach(function (b) {
        if (!byBranch[b]) return;
        host.innerHTML = '<div data-branch="' + b + '">' + byBranch[b] + "</div>";
        var box = host.querySelector('[data-branch="' + b + '"]');
        if (box) out = out.concat(parseQuestionsFrom(box));
      });
      return out;
    });
  }

  function run() {
    if (bankPage) {
      var scopeForRpc = cfg.scope || "math-question-bank";
      var viaRpc = function () {
        loadBankScope(scopeForRpc).then(function (more) {
          startQs(pickN(more, pick));
        }).catch(function () {
          fail("مش قادر أحمّل أسئلة البنك دلوقتي. حدّث الصفحة وجرب تاني.");
        });
      };
      loadBankPage().then(function (qs) {
        if (qs && qs.length) { startQs(pickN(qs, pick)); return; }
        viaRpc();
      }).catch(viaRpc);
      return;
    }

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
