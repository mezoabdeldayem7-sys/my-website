// ==========================================
// إعدادات القراءة: الخط، حجم الخط، المفضلة، الطباعة
// بتتحفظ على جهاز الطالب (localStorage) من غير حساب
// ==========================================
(function () {
  "use strict";

  var FONT_KEY = "bio.font";
  var SIZE_KEY = "bio.size";
  var FAV_KEY = "bio.favs";
  var MIN = 85;
  var MAX = 165;
  var STEP = 10;

  var FONTS = [
    { id: "default", label: "افتراضي", stack: "Arial, Tahoma, sans-serif", google: "" },
    { id: "naskh", label: "نسخ", stack: "'Noto Naskh Arabic', Arial, Tahoma, sans-serif", google: "Noto+Naskh+Arabic:wght@400;600;700" },
    { id: "amiri", label: "أميري", stack: "Amiri, 'Noto Naskh Arabic', Arial, Tahoma, serif", google: "Amiri:wght@400;700" },
    { id: "cairo", label: "كايرو", stack: "Cairo, Arial, Tahoma, sans-serif", google: "Cairo:wght@400;600;700" }
  ];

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

  function fontById(id) {
    for (var i = 0; i < FONTS.length; i++) {
      if (FONTS[i].id === id) return FONTS[i];
    }
    return FONTS[0];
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
    return { href: href, title: h1.textContent.replace(/\s+/g, " ").trim() };
  }

  function isFav(href) {
    var favs = readFavs();
    for (var i = 0; i < favs.length; i++) {
      if (favs[i].href === href) return true;
    }
    return false;
  }

  // ---------- الخط ----------
  function loadGoogleFont(spec) {
    if (!spec) return;
    if (document.querySelector('link[data-lt-font="' + spec + '"]')) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=" + spec + "&display=swap";
    link.setAttribute("data-lt-font", spec);
    document.head.appendChild(link);
  }

  function applyFont(id, save) {
    var font = fontById(id);
    if (font.google) loadGoogleFont(font.google);
    var main = document.querySelector("main");
    if (main) main.style.fontFamily = font.stack;
    if (save) set(FONT_KEY, font.id);
    var chips = document.querySelectorAll(".lt-font");
    for (var i = 0; i < chips.length; i++) {
      chips[i].setAttribute("aria-pressed", chips[i].getAttribute("data-font") === font.id ? "true" : "false");
    }
  }

  // ---------- حجم الخط ----------
  function readSize() {
    var n = parseInt(get(SIZE_KEY, "100"), 10);
    if (isNaN(n) || n < MIN || n > MAX) n = 100;
    return n;
  }

  function applySize(percent, save) {
    document.documentElement.style.setProperty("--lt-zoom", String(percent / 100));
    var label = document.querySelector(".lt-size-val");
    if (label) label.textContent = percent + "%";
    if (save) set(SIZE_KEY, String(percent));
  }

  // ---------- التنسيق ----------
  function addStyles() {
    if (document.getElementById("lt-style")) return;
    var style = document.createElement("style");
    style.id = "lt-style";
    style.textContent = [
      ":root{--lt-zoom:1}",
      "main.wrap > *{zoom:var(--lt-zoom)}",
      ".lt-fab{position:fixed;bottom:22px;left:86px;width:52px;height:52px;display:flex;align-items:center;justify-content:center;",
      "border:1px solid var(--border,rgba(231,189,69,.25));border-radius:50%;background:var(--surface,#171717);color:var(--text,#fff);",
      "font-size:23px;cursor:pointer;box-shadow:0 5px 20px rgba(0,0,0,.35);z-index:99998;transition:.25s ease;line-height:1}",
      ".lt-fab:hover{transform:translateY(-4px) scale(1.05);background:var(--gold,#d4af37);color:#111}",
      ".lt-panel{position:fixed;bottom:88px;left:16px;width:330px;max-width:calc(100vw - 32px);max-height:calc(100vh - 120px);overflow-y:auto;",
      "background:var(--surface,#141414);color:var(--text,#fff);border:1px solid var(--border,rgba(231,189,69,.25));border-radius:18px;",
      "box-shadow:0 18px 45px rgba(0,0,0,.45);padding:16px;z-index:99997;font-family:Arial,Tahoma,sans-serif;line-height:1.6;text-align:start}",
      ".lt-panel[hidden]{display:none}",
      ".lt-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}",
      ".lt-head strong{font-size:16px;color:var(--gold,#e7bd45)}",
      ".lt-close{border:none;background:transparent;color:var(--muted,#aaa);font-size:22px;cursor:pointer;line-height:1;padding:2px 6px}",
      ".lt-group{margin-bottom:16px}",
      ".lt-label{display:block;font-size:13px;font-weight:700;color:var(--muted,#aab2c0);margin-bottom:8px}",
      ".lt-fonts{display:grid;grid-template-columns:1fr 1fr;gap:8px}",
      ".lt-font{border:1px solid var(--border,rgba(231,189,69,.25));background:transparent;color:var(--text,#fff);border-radius:11px;",
      "padding:9px 10px;font-size:15px;cursor:pointer;line-height:1.4}",
      ".lt-font[aria-pressed=true]{border-color:var(--gold,#e7bd45);background:rgba(231,189,69,.14);color:var(--gold,#e7bd45);font-weight:700}",
      ".lt-size{display:flex;align-items:center;gap:8px}",
      ".lt-size button{border:1px solid var(--border,rgba(231,189,69,.25));background:transparent;color:var(--text,#fff);border-radius:10px;",
      "width:38px;height:38px;font-size:19px;cursor:pointer;line-height:1}",
      ".lt-size button:hover{border-color:var(--gold,#e7bd45);color:var(--gold,#e7bd45)}",
      ".lt-size-val{min-width:56px;text-align:center;font-weight:700;font-size:15px}",
      ".lt-reset{margin-inline-start:auto;width:auto !important;height:32px !important;font-size:12.5px !important;padding:0 10px;color:var(--muted,#aab2c0) !important}",
      ".lt-fav-toggle{width:100%;border:1px solid var(--border,rgba(231,189,69,.25));background:transparent;color:var(--text,#fff);",
      "border-radius:11px;padding:10px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}",
      ".lt-fav-toggle[aria-pressed=true]{border-color:var(--gold,#e7bd45);background:rgba(231,189,69,.14);color:var(--gold,#e7bd45)}",
      ".lt-favs{list-style:none;margin:10px 0 0;padding:0}",
      ".lt-favs li{display:flex;align-items:center;gap:8px;border:1px solid var(--border,rgba(231,189,69,.18));border-radius:10px;padding:8px 10px;margin-bottom:7px;font-size:13.5px}",
      ".lt-favs a{color:var(--text,#fff);text-decoration:none;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".lt-favs a:hover{color:var(--gold,#e7bd45)}",
      ".lt-favs .lt-empty{border:none;padding:2px 0;color:var(--muted,#aab2c0);font-size:13px;display:block}",
      ".lt-del{border:none;background:transparent;color:var(--muted,#aab2c0);font-size:15px;cursor:pointer;padding:0 4px;line-height:1}",
      ".lt-del:hover{color:#e05656}",
      ".lt-print{width:100%;border:1px solid var(--gold,#e7bd45);background:var(--gold,#e7bd45);color:#17130a;border-radius:12px;",
      "padding:12px;font-size:14.5px;font-weight:700;cursor:pointer;font-family:inherit}",
      ".lt-print:hover{filter:brightness(1.06)}",
      ".lt-star{display:inline-flex;align-items:center;gap:6px;margin:10px 0 0;border:1px solid var(--border,rgba(231,189,69,.25));",
      "background:transparent;color:var(--muted,#aab2c0);border-radius:999px;padding:7px 14px;font:inherit;font-size:13.5px;cursor:pointer}",
      ".lt-star[aria-pressed=true]{border-color:var(--gold,#e7bd45);background:rgba(231,189,69,.14);color:var(--gold,#e7bd45);font-weight:700}",
      "@media (max-width:600px){.lt-fab{width:46px;height:46px;font-size:21px;bottom:16px;left:74px}",
      ".lt-panel{bottom:74px;left:12px;width:calc(100vw - 24px);max-width:340px;padding:14px}}",
      "@media print{",
      "header,.theme-button,.lt-fab,.lt-panel,.lt-star,.lesson-nav,.lesson-row,.back-link,.eyebrow,footer,.site-ad-card,.site-ad-link,.site-ads-slot,#site-floating-ad{display:none !important}",
      "main.wrap{width:auto !important}main.wrap > *{zoom:1 !important}",
      "body{background:#fff !important;color:#111 !important;font-size:12.5pt}",
      ".intro,.body-sec,.fig,.book-fig,.credits,.note,.sum-list li{background:#fff !important;border-color:#ccc !important;box-shadow:none !important}",
      ".body-sec h2,.sub-h,.credits h3,.book-table th{color:#111 !important}",
      ".book-table th{background:#f1f1f1 !important}",
      ".fig,.book-fig,.book-table,.note{page-break-inside:avoid}",
      ".lesson-hero{padding:0 0 10px !important}.body-sec{padding:0 0 10px !important;border:none !important;border-bottom:1px solid #ddd !important;border-radius:0 !important;margin-bottom:14px !important}",
      "}"
    ].join("");
    document.head.appendChild(style);
  }

  // ---------- لوحة الإعدادات ----------
  function buildPanel() {
    var panel = document.createElement("div");
    panel.className = "lt-panel";
    panel.id = "lt-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "إعدادات القراءة");

    var fontsHtml = "";
    for (var i = 0; i < FONTS.length; i++) {
      fontsHtml += '<button type="button" class="lt-font" data-font="' + FONTS[i].id + '" aria-pressed="false" style="font-family:' + FONTS[i].stack.replace(/"/g, "&quot;") + '">' + FONTS[i].label + "</button>";
    }

    panel.innerHTML =
      '<div class="lt-head"><strong>⚙️ إعدادات القراءة</strong>' +
      '<button type="button" class="lt-close" aria-label="إغلاق">×</button></div>' +
      '<div class="lt-group"><span class="lt-label">الخط</span><div class="lt-fonts">' + fontsHtml + "</div></div>" +
      '<div class="lt-group"><span class="lt-label">حجم الخط</span><div class="lt-size">' +
      '<button type="button" class="lt-minus" aria-label="تصغير الخط">−</button>' +
      '<span class="lt-size-val">100%</span>' +
      '<button type="button" class="lt-plus" aria-label="تكبير الخط">+</button>' +
      '<button type="button" class="lt-reset">افتراضي</button></div></div>' +
      '<div class="lt-group"><span class="lt-label">المفضلة</span>' +
      '<button type="button" class="lt-fav-toggle" aria-pressed="false">⭐ احفظ الدرس في المفضلة</button>' +
      '<ul class="lt-favs"></ul></div>' +
      '<button type="button" class="lt-print">🖨️ طباعة / حفظ PDF</button>';

    document.body.appendChild(panel);

    panel.querySelector(".lt-close").addEventListener("click", function () {
      panel.hidden = true;
    });

    var fontButtons = panel.querySelectorAll(".lt-font");
    for (var j = 0; j < fontButtons.length; j++) {
      fontButtons[j].addEventListener("click", function () {
        applyFont(this.getAttribute("data-font"), true);
      });
    }

    panel.querySelector(".lt-minus").addEventListener("click", function () {
      var next = Math.max(MIN, readSize() - STEP);
      applySize(next, true);
    });

    panel.querySelector(".lt-plus").addEventListener("click", function () {
      var next = Math.min(MAX, readSize() + STEP);
      applySize(next, true);
    });

    panel.querySelector(".lt-reset").addEventListener("click", function () {
      applySize(100, true);
      applyFont("default", true);
    });

    panel.querySelector(".lt-fav-toggle").addEventListener("click", function () {
      var lesson = currentLesson();
      if (!lesson) return;
      toggleFav(lesson);
    });

    panel.querySelector(".lt-print").addEventListener("click", function () {
      window.print();
    });

    return panel;
  }

  function buildFab() {
    var fab = document.createElement("button");
    fab.type = "button";
    fab.className = "lt-fab";
    fab.id = "lt-fab";
    fab.title = "إعدادات القراءة";
    fab.setAttribute("aria-label", "إعدادات القراءة");
    fab.textContent = "⚙️";
    fab.addEventListener("click", function () {
      var panel = document.getElementById("lt-panel");
      if (!panel) return;
      panel.hidden = !panel.hidden;
      if (!panel.hidden) renderFavs();
    });
    document.body.appendChild(fab);
  }

  function buildStar() {
    var lesson = currentLesson();
    if (!lesson) return;
    var hero = document.querySelector(".lesson-hero");
    if (!hero) return;

    var star = document.createElement("button");
    star.type = "button";
    star.className = "lt-star";
    star.setAttribute("aria-pressed", "false");
    star.textContent = "⭐ أضف للمفضلة";
    star.addEventListener("click", function () {
      var now = currentLesson();
      if (now) toggleFav(now);
    });
    hero.appendChild(star);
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
    renderFavs();
  }

  function removeFav(href) {
    var favs = readFavs();
    var kept = [];
    for (var i = 0; i < favs.length; i++) {
      if (favs[i].href !== href) kept.push(favs[i]);
    }
    writeFavs(kept);
    renderFavs();
  }

  function renderFavs() {
    var lesson = currentLesson();
    var favs = readFavs();

    var toggle = document.querySelector(".lt-fav-toggle");
    if (toggle) {
      var saved = lesson ? isFav(lesson.href) : false;
      toggle.setAttribute("aria-pressed", saved ? "true" : "false");
      toggle.textContent = saved ? "⭐ شيل الدرس من المفضلة" : "⭐ احفظ الدرس في المفضلة";
      toggle.hidden = !lesson;
    }

    var star = document.querySelector(".lt-star");
    if (star && lesson) {
      var on = isFav(lesson.href);
      star.setAttribute("aria-pressed", on ? "true" : "false");
      star.textContent = on ? "⭐ في المفضلة" : "⭐ أضف للمفضلة";
    }

    var list = document.querySelector(".lt-favs");
    if (!list) return;
    list.innerHTML = "";

    if (!favs.length) {
      var empty = document.createElement("li");
      empty.className = "lt-empty";
      empty.textContent = "لسه مفيش دروس محفوظة.";
      list.appendChild(empty);
      return;
    }

    for (var i = 0; i < favs.length; i++) {
      (function (item) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = item.href;
        a.textContent = item.title || item.href;
        a.title = item.title || item.href;

        var del = document.createElement("button");
        del.type = "button";
        del.className = "lt-del";
        del.setAttribute("aria-label", "شيل من المفضلة");
        del.textContent = "✕";
        del.addEventListener("click", function (e) {
          e.preventDefault();
          removeFav(item.href);
        });

        li.appendChild(a);
        li.appendChild(del);
        list.appendChild(li);
      })(favs[i]);
    }
  }

  function init() {
    addStyles();
    buildFab();
    var panel = buildPanel();
    buildStar();
    applyFont(get(FONT_KEY, "default"), false);
    applySize(readSize(), false);
    renderFavs();

    if (location.hash === "#lt-settings") panel.hidden = false;

    // أي تغيير في التخزين من تاب تاني يتحدّث
    window.addEventListener("storage", function (e) {
      if (e.key === FAV_KEY) renderFavs();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel && !panel.hidden) panel.hidden = true;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
