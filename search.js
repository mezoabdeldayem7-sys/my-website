/* ==========================================================
   بحث الموقع — مذكرة
   الصفحات: من فهرس ثابت (search-index/pages.json) بيتحمّل مرة واحدة
   وبيتفلتر بالشعبة والصف من حساب الطالب.
   الأسئلة: من قاعدة البيانات عن طريق site_search، ودي بتتحقق من
   فتح البنك بنفسها — فالسؤال المقفول مبيوصلش للمتصفح أصلاً.
   المفتاح هنا هو المفتاح العام (publishable) بس.
   ========================================================== */
(function () {
  "use strict";

  var SB_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SB_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var STORE = "mzk.auth.v1";
  var INDEX_URL = "search-index.json";

  var MASK = { sci_general: 1, lit_general: 2, sci_azhar: 4, lit_azhar: 8 };

  var SVG = {
    q: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.2a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.1-2.8 3.9"/><path d="M12 17.4h.01"/>',
    lesson: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    summary: '<path d="M5 4h9l5 5v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M14 4v5h5"/><path d="M8 13h8M8 17h5"/>',
    bank: '<path d="M12 3 3 7.5 12 12l9-4.5z"/><path d="M3 12.5 12 17l9-4.5"/><path d="M3 17 12 21.5 21 17"/>',
    exam: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4"/><path d="M8.5 11.5l2 2 4-4"/><path d="M8.5 17h7"/>',
    material: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.2"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    alert: '<path d="M12 3.5 21 19H3z"/><path d="M12 9.5v4.5"/><path d="M12 17.2h.01"/>'
  };
  function svgIcon(name, size) {
    var s = size || 17;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (SVG[name] || SVG.material) + '</svg>';
  }

  var KIND = {
    q: { label: "سؤال", icon: "q", order: 0 },
    lesson: { label: "درس", icon: "lesson", order: 1 },
    summary: { label: "مختصر", icon: "summary", order: 2 },
    bank: { label: "بنك أسئلة", icon: "bank", order: 3 },
    exam: { label: "اختبار", icon: "exam", order: 4 },
    material: { label: "صفحة", icon: "material", order: 5 }
  };
  var GROUPS = ["q", "lesson", "summary", "bank", "exam", "material"];
  var GROUP_TITLE = {
    q: "أسئلة من البنوك", lesson: "دروس", summary: "مختصرات",
    bank: "بنوك أسئلة", exam: "اختبارات", material: "صفحات مواد"
  };

  var BANK_NAME = {
    "question-bank": "بنك أسئلة الفيزياء",
    "exams": "اختبارات الفيزياء",
    "math-question-bank": "بنك أسئلة الرياضيات",
    "math-official-exams": "امتحانات الرياضيات",
    "math-algebra-question-bank": "بنك أسئلة الجبر",
    "math-geometry-question-bank": "بنك أسئلة الهندسة الفراغية",
    "math-calculus-question-bank": "بنك أسئلة التفاضل والتكامل",
    "math-statics-question-bank": "بنك أسئلة الاستاتيكا",
    "math-dynamics-question-bank": "بنك أسئلة الديناميكا",
    "chemistry-question-bank": "بنك أسئلة الكيمياء",
    "biology-question-bank": "بنك أسئلة الأحياء",
    "geology-question-bank": "بنك أسئلة الجيولوجيا",
    "geography-question-bank": "بنك أسئلة الجغرافيا",
    "history-question-bank": "بنك أسئلة التاريخ",
    "statistics-question-bank": "بنك أسئلة الإحصاء",
    "french-question-bank": "بنك أسئلة الفرنساوي",
    "english-question-bank": "بنك أسئلة الإنجليزية",
    "english-islamic-question-bank": "بنك أسئلة إسلاميك",
    "arabic-question-bank": "بنوك أسئلة اللغة العربية",
    "adab-question-bank": "بنك أسئلة الأدب والنصوص",
    "nahw-question-bank": "بنك أسئلة النحو",
    "sarf-question-bank": "بنك أسئلة الصرف",
    "balagha-question-bank": "بنك أسئلة البلاغة",
    "mutalaa-question-bank": "بنك أسئلة المطالعة",
    "inshaa-question-bank": "بنك أسئلة الإنشاء",
    "nusus-appendix": "ملحق تدريبات النصوص",
    "arabic-aam-question-bank": "بنك أسئلة العربي (عام)",
    "quran-question-bank": "بنك أسئلة القرآن",
    "tafsir-question-bank": "بنك أسئلة التفسير",
    "hadith-question-bank": "بنك أسئلة الحديث",
    "tawheed-question-bank": "بنك أسئلة التوحيد",
    "fiqh-question-bank": "بنك أسئلة الفقه",
    "mirath-question-bank": "بنك أسئلة الميراث"
  };

  var TRIES = ["المقاومة الكهربية", "البناء الضوئي", "الحدود السياسية", "المشتقة", "الاتزان الكيميائي", "الدعامة في النبات"];

  var $ = function (id) { return document.getElementById(id); };
  var elQ = $("q"), elForm = $("sForm"), elOut = $("out"), elChips = $("chips"),
      elClear = $("clearBtn"), elSuggest = $("suggest"), elTries = $("tries");

  var state = {
    token: "", uid: "", track: "", grade: "all", mask: 15,
    index: null, hidden: {}, q: "", group: "all",
    pages: [], questions: [], locked: [], busyQ: false, reqId: 0
  };

  /* ---------------- أدوات ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  /* تطبيع عربي زي اللي في قاعدة البيانات */
  function norm(s) {
    return String(s || "")
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .toLowerCase().replace(/\s+/g, " ").trim();
  }
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE) || sessionStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }
  function uidFromToken(token) {
    try {
      var p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      var json = decodeURIComponent(atob(p).split("").map(function (c) {
        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(""));
      return JSON.parse(json).sub || "";
    } catch (e) { return ""; }
  }

  /* ---------------- تحميل بيانات الطالب ---------------- */
  function loadProfile() {
    if (!state.token || !state.uid) return Promise.resolve();
    return fetch(SB_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(state.uid) + "&select=track,grade", {
      headers: { apikey: SB_KEY, Authorization: "Bearer " + state.token }
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        if (!rows || !rows.length) return;
        var t = rows[0].track || "";
        if (MASK[t]) { state.track = t; state.mask = MASK[t]; }
        state.grade = rows[0].grade || "all";
      })
      .catch(function () {});
  }

  function loadHidden() {
    return fetch(SB_URL + "/rest/v1/rpc/public_hidden_pages", {
      method: "POST",
      headers: { apikey: SB_KEY, "Content-Type": "application/json" },
      body: "{}"
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (list) {
        if (!Array.isArray(list)) return;
        list.forEach(function (u) { if (u) state.hidden[String(u).split("/").pop()] = 1; });
      })
      .catch(function () {});
  }

  function loadIndex() {
    return fetch(INDEX_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("index " + r.status); return r.json(); })
      .then(function (data) {
        state.index = data;
        state.subjects = data.subjects || {};
        state.pages = (data.pages || []).filter(function (p) {
          if (state.hidden[p.u]) return false;                        /* صفحة متخفية من اللوحة */
          if ((p.m & state.mask) === 0) return false;                 /* مادة مش من شعبة الطالب */
          if (state.grade !== "all" && p.g !== state.grade) return false; /* صف تاني */
          return true;
        });
      });
  }

  /* ---------------- البحث في الصفحات ---------------- */
  function scorePage(p, tokens, phrase) {
    var t = norm(p.t), h = norm(p.h || ""), x = norm(p.x || "");
    var s = 0, i;
    if (!tokens.length) return 0;
    for (i = 0; i < tokens.length; i++) {
      var w = tokens[i], hit = false;
      if (t.indexOf(w) > -1) { s += 26; hit = true; }
      else if (h.indexOf(w) > -1) { s += 12; hit = true; }
      else if (x.indexOf(w) > -1) { s += 7; hit = true; }
      if (!hit) return 0;                    /* كل الكلمات لازم تكون موجودة */
    }
    if (phrase && t.indexOf(phrase) > -1) s += 45;
    else if (phrase && h.indexOf(phrase) > -1) s += 18;
    else if (phrase && x.indexOf(phrase) > -1) s += 10;
    if (t === phrase) s += 60;
    if (t.indexOf(phrase) === 0) s += 25;
    s += (5 - (KIND[p.k] ? KIND[p.k].order : 5));
    if (p.u === "index.html" || p.u === "search.html") s -= 18;
    return s;
  }

  function searchPages(q) {
    var phrase = norm(q);
    var tokens = phrase.split(" ").filter(function (w) { return w.length > 1; }).slice(0, 6);
    if (!tokens.length) { state.pages = []; return; }
    var out = [];
    for (var i = 0; i < state.pages.length; i++) {
      var s = scorePage(state.pages[i], tokens, phrase);
      if (s > 0) out.push({ p: state.pages[i], s: s });
    }
    out.sort(function (a, b) { return b.s - a.s; });
    state.pages = out.slice(0, 60).map(function (o) { return o.p; });
  }

  /* ---------------- البحث في الأسئلة (سيرفر) ---------------- */
  function searchQuestions(q) {
    var myReq = ++state.reqId;
    state.busyQ = true;
    var ctrl = null, timer = null;
    var opts = {
      method: "POST",
      headers: { apikey: SB_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_q: q, p_limit: 40 })
    };
    if (state.token) opts.headers.Authorization = "Bearer " + state.token;
    if (typeof AbortController === "function") {
      ctrl = new AbortController(); opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 12000);
    }
    return fetch(SB_URL + "/rest/v1/rpc/site_search", opts)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (timer) clearTimeout(timer);
        if (myReq !== state.reqId) return;
        state.busyQ = false;
        if (!d || typeof d !== "object") { state.questions = []; state.locked = []; return; }
        state.questions = Array.isArray(d.rows) ? d.rows : [];
        state.locked = Array.isArray(d.locked) ? d.locked : [];
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        if (myReq !== state.reqId) return;
        state.busyQ = false;
        state.questions = []; state.locked = [];
      });
  }

  /* ---------------- تلوين الكلمة ---------------- */
  function highlight(text, tokens) {
    var raw = String(text || "");
    if (!tokens.length) return esc(raw);
    var n = norm(raw);
    /* بنلاقي مواضع الكلمات على النص المطبّع، وبنلوّن نفس المواضع في النص الأصلي */
    var marks = [], i, j;
    for (i = 0; i < tokens.length; i++) {
      var w = tokens[i], from = 0, idx;
      while ((idx = n.indexOf(w, from)) > -1) { marks.push([idx, idx + w.length]); from = idx + w.length; }
    }
    if (!marks.length) return esc(raw);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var merged = [marks[0]];
    for (i = 1; i < marks.length; i++) {
      var last = merged[merged.length - 1];
      if (marks[i][0] <= last[1]) last[1] = Math.max(last[1], marks[i][1]);
      else merged.push(marks[i]);
    }
    var out = "", pos = 0;
    for (j = 0; j < merged.length; j++) {
      var a = merged[j][0], b = merged[j][1];
      if (a > pos) out += esc(raw.slice(pos, a));
      out += "<mark>" + esc(raw.slice(a, b)) + "</mark>";
      pos = b;
    }
    out += esc(raw.slice(pos));
    return out;
  }

  function trimAround(text, tokens, size) {
    var n = norm(text), at = -1, i;
    for (i = 0; i < tokens.length && at < 0; i++) at = n.indexOf(tokens[i]);
    if (at < 0 || at < size * 0.6) return text.slice(0, size * 2);
    var start = Math.max(0, at - Math.floor(size * 0.6));
    return "…" + text.slice(start, start + size * 2);
  }

  /* ---------------- الرسم ---------------- */
  function chipCounts() {
    var c = { q: state.questions.length + state.locked.length, lesson: 0, summary: 0, bank: 0, exam: 0, material: 0 };
    state.pages.forEach(function (p) { c[p.k] = (c[p.k] || 0) + 1; });
    var total = c.q + c.lesson + c.summary + c.bank + c.exam + c.material;
    c.all = total;
    return c;
  }

  function renderChips() {
    var c = chipCounts();
    Object.keys(c).forEach(function (k) {
      var b = $("c-" + k);
      if (b) b.textContent = c[k] ? arNum(c[k]) : "";
    });
    [].forEach.call(elChips.querySelectorAll(".chip"), function (chip) {
      var g = chip.getAttribute("data-g");
      chip.hidden = g !== "all" && !c[g];
      var on = g === state.group;
      chip.classList.toggle("on", on);
      chip.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function pageHit(p, tokens) {
    var k = KIND[p.k] || KIND.material;
    var subj = (state.subjects && state.subjects[p.s]) || "";
    var snip = p.x ? trimAround(p.x, tokens, 90) : "";
    return '<a class="hit" href="' + esc(p.u) + '">' +
      '<div class="hit-top"><span class="hit-ico">' + svgIcon(k.icon) + '</span><div>' +
        '<h3>' + highlight(p.t, tokens) + '</h3>' +
        '<div class="meta">' + (subj ? '<span>' + esc(subj) + '</span><span class="dot"></span>' : "") +
          '<span>' + k.label + '</span></div>' +
      '</div></div>' +
      (snip ? '<p class="snip">' + highlight(snip, tokens) + '</p>' : "") +
      '</a>';
  }

  function questionHit(r, tokens) {
    var bank = BANK_NAME[r.s] || "بنك أسئلة";
    var txt = String(r.x || "").replace(/^(?:[٠-٩0-9]+\s*[.)\-]\s*)/, "");
    var shown = trimAround(txt, tokens, 80).slice(0, 220);
    return '<a class="hit q-hit" href="' + esc(scopePage(r.s)) + '">' +
      '<div class="hit-top"><span class="hit-ico">' + svgIcon('q') + '</span><div>' +
        '<h3>' + highlight(shown, tokens) + '</h3>' +
        '<div class="meta"><span>' + esc(bank) + '</span><span class="dot"></span><span>افتح السؤال في البنك</span></div>' +
      '</div></div>' +
      '</a>';
  }

  function lockedCard(l) {
    var name = BANK_NAME[l.s] || "بنك أسئلة";
    var n = Number(l.c) || 0;
    return '<a class="locked-card" href="' + esc(scopePage(l.s)) + '">' +
      '<span class="lk">' + svgIcon('lock', 19) + '</span><div><b>' + esc(name) + '</b>' +
      '<span>' + arNum(n) + ' سؤال مطابق — البنك مقفول</span></div>' +
      '<span class="go">افتح البنك</span></a>';
  }

  function scopePage(scope) {
    if (scope === "nusus-appendix") return "nusus.html";
    if (scope === "math-official-exams") return "math-exams.html";
    if (scope === "exams") return "exams.html";
    return scope + ".html";
  }

  function render() {
    var tokens = norm(state.q).split(" ").filter(function (w) { return w.length > 1; }).slice(0, 6);
    var html = "", shown = 0;
    var g = state.group;

    if (!state.q || tokens.length === 0) {
      elOut.innerHTML = "";
      elSuggest.hidden = false;
      renderChips();
      return;
    }
    elSuggest.hidden = true;

    var wantQ = g === "all" || g === "q";
    if (wantQ) {
      var qHtml = "";
      state.questions.forEach(function (r) { qHtml += questionHit(r, tokens); });
      state.locked.forEach(function (l) { qHtml += lockedCard(l); });
      if (state.busyQ && !qHtml) {
        qHtml = '<div class="skel"></div><div class="skel"></div>';
      }
      if (qHtml) {
        shown++;
        html += '<div class="group"><div class="ghead"><h2>' + GROUP_TITLE.q + '</h2>' +
          '<span class="n">' + arNum(state.questions.length + state.locked.length) + '</span>' +
          '<span class="rule"></span></div>' + qHtml + '</div>';
      }
    }

    GROUPS.forEach(function (k) {
      if (k === "q") return;
      if (g !== "all" && g !== k) return;
      var list = state.pages.filter(function (p) { return p.k === k; });
      if (!list.length) return;
      shown++;
      html += '<div class="group"><div class="ghead"><h2>' + GROUP_TITLE[k] + '</h2>' +
        '<span class="n">' + arNum(list.length) + '</span><span class="rule"></span></div>' +
        list.map(function (p) { return pageHit(p, tokens); }).join("") + '</div>';
    });

    if (!shown) {
      html = '<div class="state"><div class="big">' + svgIcon('search', 34) + '</div><b>مفيش نتايج عن «' + esc(state.q) + '»</b>' +
        '<p>جرّب كلمة أقصر، أو اسم الدرس زي ما هو مكتوب في الموقع.<br>لو بتدوّر على سؤال، اكتب أول كلمتين منه.</p></div>';
    }
    elOut.innerHTML = html;
    renderChips();
  }

  /* ---------------- دورة البحث ---------------- */
  var tPage = null, tQ = null;

  function run(immediate) {
    var q = (elQ.value || "").trim();
    state.q = q;
    elClear.classList.toggle("on", !!q);
    try {
      var u = new URL(location.href);
      if (q) u.searchParams.set("q", q); else u.searchParams.delete("q");
      history.replaceState(null, "", u.toString());
    } catch (e) {}

    if (q.length < 2) {
      state.pages = []; state.questions = []; state.locked = []; state.busyQ = false;
      render();
      return;
    }

    if (tPage) clearTimeout(tPage);
    tPage = setTimeout(function () { searchPages(q); render(); }, immediate ? 0 : 90);

    if (tQ) clearTimeout(tQ);
    tQ = setTimeout(function () {
      state.busyQ = true; render();
      searchQuestions(q).then(render);
    }, immediate ? 0 : 260);

    if (!immediate) render();
  }

  /* ---------------- أحداث ---------------- */
  elForm.addEventListener("submit", function (e) { e.preventDefault(); elQ.blur(); run(true); });
  elQ.addEventListener("input", function () { run(false); });
  elQ.addEventListener("search", function () { run(true); });
  elClear.addEventListener("click", function () {
    elQ.value = ""; state.q = ""; state.group = "all";
    state.pages = []; state.questions = []; state.locked = [];
    elClear.classList.remove("on");
    elQ.focus(); render();
  });
  elChips.addEventListener("click", function (e) {
    var chip = e.target.closest ? e.target.closest(".chip") : null;
    if (!chip) return;
    state.group = chip.getAttribute("data-g") || "all";
    render();
  });

  TRIES.forEach(function (t) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "try"; b.textContent = t;
    b.addEventListener("click", function () { elQ.value = t; run(true); elQ.blur(); });
    elTries.appendChild(b);
  });

  /* ---------------- الإقلاع ---------------- */
  function boot() {
    var s = readSession();
    if (s) { state.token = s.access_token; state.uid = uidFromToken(s.access_token); }

    Promise.all([loadProfile(), loadHidden()])
      .then(loadIndex)
      .then(function () {
        var q = "";
        try { q = new URLSearchParams(location.search).get("q") || ""; } catch (e) {}
        if (q) { elQ.value = q; run(true); }
        else {
          render();
          if (window.matchMedia && window.matchMedia("(min-width:700px)").matches) {
            try { elQ.focus(); } catch (e) {}
          }
        }
      })
      .catch(function () {
        elOut.innerHTML = '<div class="state"><div class="big">' + svgIcon('alert', 32) + '</div><b>مش قادرين نحمّل الفهرس دلوقتي</b>' +
          '<p>اتأكد من النت وحدّث الصفحة.</p></div>';
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
