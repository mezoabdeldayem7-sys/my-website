// ==========================================
// أدوات الدرس: نجمة المفضلة وزر الطباعة
// الإعدادات نفسها (الخط وحجمه) بقت في صفحة setting.html
// المفضلة بتتحفظ على جهاز الطالب في نفس مكان إعدادات الموقع
// ==========================================
(function () {
  "use strict";

  var FAV_KEY = "bio.favs";

  function t(ar) {
    return window.SiteI18n ? window.SiteI18n.t(ar) : ar;
  }

  function get(key, fallback) {
    try {
      var v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  function readFavs() {
    try {
      var list = JSON.parse(get(FAV_KEY, "[]"));
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function writeFavs(list) {
    set(FAV_KEY, JSON.stringify(list));
  }

  function currentLesson() {
    var h1 = document.querySelector(".lesson-hero h1");
    if (!h1) return null;
    var href = (location.pathname.split("/").pop() || "index.html");
    // بنحفظ اسم الدرس بالعربي دايمًا، حتى لو الطالب قاعد بالإنجليزي
    var title = (h1.getAttribute("data-ar") || h1.textContent).replace(/\s+/g, " ").trim();
    return { href: href, title: title };
  }

  function isFav(href) {
    var favs = readFavs();
    for (var i = 0; i < favs.length; i++) {
      if (favs[i].href === href) return true;
    }
    return false;
  }

  function toggleFav(lesson) {
    var favs = readFavs();
    var found = -1;
    for (var i = 0; i < favs.length; i++) {
      if (favs[i].href === lesson.href) found = i;
    }
    if (found >= 0) favs.splice(found, 1);
    else favs.unshift({ href: lesson.href, title: lesson.title });
    writeFavs(favs);
    renderStar();
  }

  function addStyles() {
    if (document.getElementById("lt-style")) return;
    var style = document.createElement("style");
    style.id = "lt-style";
    style.textContent = [
      ".lt-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}",
      ".lt-star,.lt-print{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--border,rgba(231,189,69,.25));",
      "background:transparent;color:var(--muted,#aab2c0);border-radius:999px;padding:7px 14px;font:inherit;font-size:13.5px;",
      "cursor:pointer;line-height:1.4}",
      ".lt-star:hover,.lt-print:hover{border-color:var(--gold,#e7bd45);color:var(--gold,#e7bd45)}",
      ".lt-star[aria-pressed=true]{border-color:var(--gold,#e7bd45);background:rgba(231,189,69,.14);color:var(--gold,#e7bd45);font-weight:700}",
      "@media print{",
      "header,.theme-button,.lt-actions,.lt-star,.lt-print,.lesson-nav,.lesson-row,.back-link,.eyebrow,footer,",
      ".site-ad-card,.site-ad-link,.site-ads-slot,#site-floating-ad{display:none !important}",
      "main.wrap{width:auto !important}main.wrap > *{zoom:1 !important}",
      "body{background:#fff !important;color:#111 !important;font-size:12.5pt}",
      ".intro,.body-sec,.fig,.book-fig,.credits,.note,.sum-list li{background:#fff !important;border-color:#ccc !important;box-shadow:none !important}",
      ".body-sec h2,.sub-h,.credits h3,.book-table th{color:#111 !important}",
      ".book-table th{background:#f1f1f1 !important}",
      ".fig,.book-fig,.book-table,.note{page-break-inside:avoid}",
      ".lesson-hero{padding:0 0 10px !important}",
      ".body-sec{padding:0 0 10px !important;border:none !important;border-bottom:1px solid #ddd !important;border-radius:0 !important;margin-bottom:14px !important}",
      "}"
    ].join("");
    document.head.appendChild(style);
  }

  function renderStar() {
    var star = document.querySelector(".lt-star");
    if (!star) return;
    var lesson = currentLesson();
    if (!lesson) {
      star.hidden = true;
      return;
    }
    var on = isFav(lesson.href);
    star.setAttribute("aria-pressed", on ? "true" : "false");
    star.textContent = t(on ? "⭐ في المفضلة" : "⭐ أضف للمفضلة");
  }

  function buildActions() {
    var lesson = currentLesson();
    var hero = document.querySelector(".lesson-hero");
    if (!hero) return;

    var row = document.createElement("div");
    row.className = "lt-actions";

    if (lesson) {
      var star = document.createElement("button");
      star.type = "button";
      star.className = "lt-star";
      star.setAttribute("aria-pressed", "false");
      star.textContent = t("⭐ أضف للمفضلة");
      star.addEventListener("click", function () {
        var now = currentLesson();
        if (now) toggleFav(now);
      });
      row.appendChild(star);
    }

    var print = document.createElement("button");
    print.type = "button";
    print.className = "lt-print";
    print.textContent = t("🖨️ طباعة / حفظ PDF");
    print.addEventListener("click", function () {
      window.print();
    });
    row.appendChild(print);

    hero.appendChild(row);
  }

  function init() {
    addStyles();
    buildActions();
    renderStar();

    window.addEventListener("storage", function (e) {
      if (e.key === FAV_KEY) renderStar();
    });

    window.addEventListener("site:lang", function () {
      renderStar();
      var print = document.querySelector(".lt-print");
      if (print) print.textContent = t("🖨️ طباعة / حفظ PDF");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
