/* ==========================================================
 شعبة الطالب — مذكرة
 بتقرا شعبة الحساب من البروفايل وتوري مواد شعبته بس في الرئيسية.
 مفيش فلتر في الصفحة: الطالب مش بيقدر يختار شعبة تانية من الشاشة.
 الكروت اللي بتتضاف من لوحة الأدمن (content-live.js) بتتفلتر برضه.
 لو مفيش شعبة (أو مفيش حساب) الصفحة بتفضل زي ما هي: كل المواد.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var VALID = ["sci_general", "lit_general", "sci_azhar", "lit_azhar"];

  var CURRENT = "";
  var GRADE = "g3";
  var ADMIN_GRADE = "g3"; /* للأدمن (grade=all): الصف اللي بيتصفحّه دلوقتي */
  var GRADES = ["g1", "g2", "g3"];
  /* الأقسام اللي بتظهر لما الحساب بيشوف أكتر من صف (الأدمن) */
  var SECTIONS = [
    ["g3", "تالتة ثانوي", "الصف الثالث الثانوي"],
    ["g2", "تانية ثانوي", "الصف الثاني الثانوي"],
    ["g1", "أولى ثانوي", "الصف الأول الثانوي"]
  ];

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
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
      return JSON.parse(json).sub || null;
    } catch (e) { return null; }
  }

  /* علامة المسار على <html> — CSS بيستخدمها لنصوص الكروت (عام / أزهر) */
  function markTrack() {
    try {
      if (CURRENT) document.documentElement.setAttribute("data-mzk-track", CURRENT);
      else document.documentElement.removeAttribute("data-mzk-track");
    } catch (e) {}
  }

  /* توازن شبكة المواد: آخر صف يتوسّط بدل ما كارت يقع لوحده على جنب */
  function balanceGrid() {
    [].forEach.call(document.querySelectorAll("#subjects .subject-cards"), balanceOne);
  }

  function balanceOne(grid) {
    var cards = [].slice.call(grid.querySelectorAll(".subject-card")).filter(function (c) { return !c.hidden; });
    cards.forEach(function (c) { c.style.removeProperty("grid-column"); });
    if (!cards.length) return;
    var cols = 1;
    try {
      cols = (getComputedStyle(grid).gridTemplateColumns || "").trim().split(/\s+/).filter(Boolean).length || 1;
    } catch (e) { cols = 1; }
    var rem = cards.length % cols;
    if (rem === 0) return;
    if (cols <= 2) { cards[cards.length - 1].style.gridColumn = "1 / -1"; return; }
    var start = Math.floor((cols - rem) / 2) + 1;
    cards.slice(cards.length - rem).forEach(function (c, i) {
      c.style.gridColumn = (start + i) + " / span 1";
    });
  }

  function arNum(n) {
    return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); });
  }

  /* المسار اللي الكارت مخصوص بيه: أزهر بس أو عام بس. اللي بيظهر للاتنين من غير شارة */
  function trackChip(card) {
    var t = (card.getAttribute("data-tracks") || "").trim();
    var sys = (card.getAttribute("data-system") || "").trim();
    var azhar, general;
    if (t) { azhar = /azhar/.test(t); general = /general/.test(t); }
    else if (sys === "azhar") { azhar = true; general = false; }
    else if (sys === "general") { azhar = false; general = true; }
    else { return ""; }
    if (azhar && !general) return "أزهر";
    if (general && !azhar) return "عام";
    return "";
  }

  /* قسم لكل صف — بيتبني مرة واحدة لما الحساب يبقى شايف أكتر من صف */
  function buildSections() {
    if (!groupMode()) return;
    if (document.getElementById("mzk-grade-sections")) return;
    var grid = document.querySelector("#subjects .subject-cards");
    if (!grid || !grid.parentNode) return;
    var cards = [].slice.call(grid.querySelectorAll(".subject-card"));
    if (!cards.length) return;

    var style = document.createElement("style");
    style.id = "mzk-grade-sections";
    style.textContent = [
      ".mzk-grade-block{margin:0 0 34px}",
      ".mzk-grade-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 16px;padding-inline-start:14px;border-inline-start:4px solid var(--gold)}",
      ".mzk-grade-head h3{margin:0;font-size:20px;font-weight:800;color:var(--text)}",
      ".mzk-grade-head span{font-size:13px;color:var(--muted)}",
      ".mzk-track-chip{position:absolute;top:14px;inset-inline-end:14px;font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;border:1px solid var(--border);background:var(--field);color:var(--muted)}",
      "@media(max-width:560px){.mzk-grade-head h3{font-size:18px}.mzk-grade-block{margin-bottom:26px}}"
    ].join("");
    document.head.appendChild(style);

    var groups = { g3: [], g2: [], g1: [] };
    var shared = [];
    cards.forEach(function (c) {
      var gl = (c.getAttribute("data-grades") || "g3").trim().split(/\s+/).filter(Boolean);
      if (c.id === "bookletsCard") gl = ["g1", "g2"];
      if (gl.length > 1) { shared.push(c); return; }
      (groups[gl[0]] || (groups[gl[0]] = [])).push(c);
    });

    var parent = grid.parentNode;
    var marker = document.createComment("mzk-sections-anchor");
    parent.insertBefore(marker, grid);
    parent.removeChild(grid);
    [].slice.call(grid.childNodes).forEach(function (n) { grid.removeChild(n); });

    var frag = document.createDocumentFragment();

    function block(title, sub, list, useGrid) {
      if (!list.length) return;
      var chips = list.map(trackChip);
      var allAzhar = chips.every(function (x) { return x === "أزهر"; });
      if (allAzhar) sub += " — أزهر";
      var wrap = document.createElement("div");
      wrap.className = "mzk-grade-block";
      var head = document.createElement("div");
      head.className = "mzk-grade-head";
      var h = document.createElement("h3");
      h.textContent = title;
      var sp = document.createElement("span");
      sp.textContent = sub;
      head.appendChild(h);
      head.appendChild(sp);
      wrap.appendChild(head);
      var g = useGrid || document.createElement("div");
      g.className = "cards subject-cards";
      list.forEach(function (c, i) {
        c.hidden = false;
        var chip = allAzhar ? "" : chips[i];
        if (chip && !c.querySelector(".mzk-track-chip")) {
          var el = document.createElement("span");
          el.className = "mzk-track-chip";
          el.textContent = chip;
          c.appendChild(el);
        }
        g.appendChild(c);
      });
      wrap.appendChild(g);
      frag.appendChild(wrap);
    }

    block("مشترك بين الصفوف", "بيظهر لكل الصفوف", shared, null);
    SECTIONS.forEach(function (row) {
      var list = groups[row[0]] || [];
      if (!list.length) return;
      block(row[1], row[2] + " — " + arNum(list.length) + " مادة", list, row[0] === "g3" ? grid : null);
    });

    parent.insertBefore(frag, marker);
    parent.removeChild(marker);
    balanceGrid();
  }

  /* الأدمن (grade = all) ومن غير ?grade= في اللينك: بيشوف كل الصفوف مقسّمة أقسام */
  function groupMode() {
    return GRADE === "all" && !urlGrade();
  }

  function filterCards() {
    var grouped = groupMode();
    document.querySelectorAll(".subject-card").forEach(function (card) {
      /* فلتر الصف: الكارت من غير data-grades = تالتة (عشان مانكسرش حاجة) */
      var glist = (card.getAttribute("data-grades") || "g3").trim();
      /* كارت الملازم لأولى وتانية بس — تالتة مش بيشوفه */
      if (card.id === "bookletsCard") glist = "g1 g2";
      var shown = grouped ? "all" : ((GRADE === "all") ? ADMIN_GRADE : GRADE);
      var gradeOk = (shown === "all") || glist.split(/\s+/).indexOf(shown) !== -1;
      if (!gradeOk) { card.hidden = true; return; }
      if (!CURRENT) { card.hidden = false; return; }
      var list = (card.getAttribute("data-tracks") || "").trim();
      if (list) {
        /* كروت الموقع: شعبة الطالب بالظبط (علمي/أدبي × عام/أزهر) */
        card.hidden = list.split(/\s+/).indexOf(CURRENT) === -1;
        return;
      }
      /* كروت لوحة الأدمن اللي بالنظام الثلاثي القديم */
      var t = (card.getAttribute("data-track") || "both").trim();
      card.hidden = !(t === "both" || (t === "sci" && CURRENT.indexOf("sci_") === 0) || (t === "lit" && CURRENT.indexOf("lit_") === 0));
    });
    balanceGrid();
  }

  function emptyState() {
    if (groupMode()) {
      var n0 = document.getElementById("gradeEmpty");
      if (n0) n0.hidden = true;
      var st0 = document.querySelector("#subjects .feature-strip");
      if (st0) st0.hidden = false;
      return;
    }
    var grid = document.querySelector("#subjects .subject-cards");
    if (!grid) return;
    var note = document.getElementById("gradeEmpty");
    var any = [].slice.call(grid.querySelectorAll(".subject-card")).some(function (c) { return !c.hidden; });
    var strip = document.querySelector("#subjects .feature-strip");
    if (strip) strip.hidden = !any;
    if (any) { if (note) note.hidden = true; return; }
    if (!note) {
      note = document.createElement("p");
      note.id = "gradeEmpty";
      note.className = "sub";
      note.style.cssText = "grid-column:1/-1;text-align:center;padding:18px 0;color:var(--muted);font-size:15px";
      note.textContent = "مواد صفك هتنزل هنا قريب — بنجهّزها دلوقتي.";
      grid.appendChild(note);
    }
    note.hidden = false;
  }

  function applyHideGrades() {
    var shown = (GRADE === "all") ? ADMIN_GRADE : GRADE;
    var els = document.querySelectorAll("[data-hide-grades]");
    [].forEach.call(els, function (el) {
      var list = (el.getAttribute("data-hide-grades") || "").split(/\s+/);
      el.classList.toggle("hide-for-grade", list.indexOf(shown) !== -1);
    });

    /* الإعلان اللي بيغطي الشاشة والإعلانات اللي بتتحقن بالجافاسكريبت:
       بنقفلها من المصدر (ads.js و interstitial.js بيحترموا data-no-ads / data-no-interstitial) */
    var noAds = (shown === "g1" || shown === "g2");
    var root = document.documentElement;
    if (noAds) {
      root.setAttribute("data-no-ads", "");
      root.setAttribute("data-no-interstitial", "");
      var inter = document.getElementById("site-interstitial");
      if (inter && inter.parentNode) {
        inter.parentNode.removeChild(inter);
        root.style.overflow = "";
        if (document.body) document.body.style.paddingLeft = "";
      }
    } else {
      root.removeAttribute("data-no-ads");
      root.removeAttribute("data-no-interstitial");
    }
  }

  /* سويتشر الصف: مش ظاهر للطالب خلاص.
     الأدمن بس هو اللي بيقدر يشوف صف تاني، وده من اللينك: ?grade=g1 / ?grade=g2 / ?grade=g3 */
  function urlGrade() {
    try {
      var g = new URLSearchParams(location.search).get("grade");
      return (g && GRADES.indexOf(g) !== -1) ? g : "";
    } catch (e) { return ""; }
  }

  function setupSwitch() {
    var box = document.getElementById("gradeSwitch");
    var wanted = urlGrade();
    if (GRADE !== "all" || !wanted) {
      if (box && box.parentNode) box.parentNode.removeChild(box);
      return;
    }
    if (!box) {
      var grid = document.querySelector("#subjects .subject-cards");
      if (!grid || !grid.parentNode) return;
      box = document.createElement("div");
      box.id = "gradeSwitch";
      box.style.cssText = "display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 18px";
      var lbl = document.createElement("span");
      lbl.textContent = "اعرض مواد:";
      lbl.style.cssText = "color:var(--muted);font-size:14px;margin-inline-end:4px";
      box.appendChild(lbl);
      [["g3", "الثالث الثانوي"], ["g2", "الثاني الثانوي"], ["g1", "الأول الثانوي"]].forEach(function (pair) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("data-grade", pair[0]);
        b.textContent = pair[1];
        box.appendChild(b);
      });
      grid.parentNode.insertBefore(box, grid);
    }
    [].forEach.call(box.querySelectorAll("button[data-grade]"), function (b) {
      var on = b.getAttribute("data-grade") === ADMIN_GRADE;
      b.style.cssText = "font-family:inherit;font-size:14px;font-weight:700;padding:8px 16px;border-radius:999px;cursor:pointer;border:1px solid " +
        (on ? "var(--gold)" : "var(--border)") + ";background:" + (on ? "var(--gold)" : "var(--panel)") +
        ";color:" + (on ? "#141008" : "var(--text)");
      if (b.__wired) return;
      b.__wired = true;
      b.addEventListener("click", function () {
        ADMIN_GRADE = b.getAttribute("data-grade") || "g3";
        filterCards(); emptyState(); applyHideGrades(); setupSwitch();
      });
    });
  }

  function apply(track, grade) {
    if (VALID.indexOf(track) !== -1) CURRENT = track;
    markTrack();
    if (grade === "all" || GRADES.indexOf(grade) !== -1) GRADE = grade;
    var ug = urlGrade();
    if (ug) ADMIN_GRADE = ug;
    filterCards();
    emptyState();
    applyHideGrades();
    setupSwitch();
    buildSections();
    filterCards();
    emptyState();

    /* كروت لوحة الأدمن بتوصل بعدين → نعيد الفلترة أول ما تتضاف */
    var grid = document.querySelector("#subjects .subject-cards");
    if (grid && typeof MutationObserver === "function") {
      new MutationObserver(function () { filterCards(); emptyState(); }).observe(grid, { childList: true });
    }
  }

  function run() {
    var s = readSession();
    if (!s) return;
    var uid = uidFromToken(s.access_token);
    if (!uid) return;
    fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(uid) + "&select=track,grade", {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + s.access_token }
    }).then(function (res) { return res.ok ? res.json() : null; })
      .then(function (rows) {
        if (!rows || !rows.length) return;
        apply(rows[0].track, rows[0].grade);
      })
      .catch(function () {});
  }

  var rzTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rzTimer);
    rzTimer = setTimeout(balanceGrid, 150);
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
