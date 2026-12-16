// ==========================================
// راحة القراءة: شريط تكبير الخط + وضع ليلي/نهاري فوق كل صفحة
// الحجم والمظهر بيتحفظوا على جهاز الطالب (نفس مفاتيح theme.js)
// ==========================================
(function () {
  "use strict";

  if (window.SiteReading) return;

  var MIN = 85, MAX = 165, STEP = 10;

  // أيقونات SVG مضمّنة بدل الإيموجي: بتظهر على أي جهاز
  var SUN = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false" style="vertical-align:-2px;margin-inline-end:5px"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.4v2.4M12 19.2v2.4M2.4 12h2.4M19.2 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7"/></g></svg>';
  var MOON = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false" style="vertical-align:-2px;margin-inline-end:5px"><path d="M20 14.6A8.4 8.4 0 0 1 9.4 4a8.6 8.6 0 1 0 10.6 10.6z" fill="currentColor"/></svg>';

  function L(ar, en) {
    var lang = (window.getSiteLang && window.getSiteLang()) ||
      document.documentElement.getAttribute("data-lang") || "ar";
    return lang === "en" ? en : ar;
  }

  function pageFile() {
    return (location.pathname.split("/").pop() || "index.html");
  }

  function isSkipped() {
    return /^(admin|mushaf|lap|lab|lab-waves|biology-lab|translator)\.html$/.test(pageFile());
  }

  function currentSize() {
    var n = 100;
    if (window.getSiteSize) {
      try { n = window.getSiteSize(); } catch (e) {}
    }
    return n;
  }

  function setSize(n) {
    if (window.setSiteSize) {
      try { window.setSiteSize(n); } catch (e) {}
    }
    syncSize();
  }

  // ---------- ستايل القراءة ----------
  function addStyle() {
    if (document.getElementById("reading-style")) return;
    var css = [
      // شريط التحكم
      ".rd-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0 4px}",
      ".rd-group{display:inline-flex;align-items:center;gap:2px;border:1px solid var(--border,rgba(231,189,69,.25));",
      "background:var(--surface,#121722);border-radius:999px;padding:3px}",
      ".rd-btn{border:0;background:transparent;color:var(--text,#f5f5f5);font:inherit;font-size:15px;font-weight:700;",
      "line-height:1;min-width:38px;height:34px;border-radius:999px;cursor:pointer;display:inline-flex;",
      "align-items:center;justify-content:center}",
      ".rd-btn:hover{background:rgba(231,189,69,.16);color:var(--gold,#e7bd45)}",
      ".rd-btn[disabled]{opacity:.35;cursor:default}",
      ".rd-val{min-width:52px;text-align:center;font-size:13px;color:var(--muted,#aab2c0);font-weight:700}",
      ".rd-label{font-size:13px;color:var(--muted,#aab2c0)}",
      ".rd-theme{min-width:74px;padding:0 12px;font-size:13.5px;font-weight:700}",
      "main.wrap p,main.wrap li,main.wrap .intro,main.wrap .sum-list li{",
      "font-size:calc(var(--site-zoom,1) * 16.4px);line-height:1.9}",
      // الخط والمسافة على الموبايل
      "@media (max-width:640px){",
      "main.wrap p,main.wrap li,main.wrap .intro,main.wrap .note,main.wrap .sum-list li,",
      "main:not(.wrap) p,main:not(.wrap) li{font-size:calc(var(--site-zoom,1) * 17.4px);line-height:2.05;",
      "letter-spacing:.1px}",
      "main.wrap p,main.wrap li{margin-bottom:14px}",
      "main.wrap .body-sec h2{font-size:calc(var(--site-zoom,1) * 21px);line-height:1.6;margin-bottom:12px}",
      "main.wrap .sub-h{font-size:calc(var(--site-zoom,1) * 17.6px)}",
      "main.wrap .meta-line,main.wrap .intro{font-size:calc(var(--site-zoom,1) * 16.6px);line-height:1.95}",
      "main.wrap{width:94%}",
      "}"
    ].join("");
    var style = document.createElement("style");
    style.id = "reading-style";
    style.textContent = css;
    document.head.appendChild(style);
  }

  // ---------- الشريط ----------
  var bar, minus, plus, val, themeBtn;

  function syncSize() {
    if (!val) return;
    var n = currentSize();
    val.textContent = n + "%";
    if (minus) minus.disabled = n <= MIN;
    if (plus) plus.disabled = n >= MAX;
  }

  function syncTheme() {
    if (!themeBtn) return;
    var light = document.body.classList.contains("light-mode");
    themeBtn.innerHTML = (light ? MOON : SUN) + '<span>' +
      (light ? L("ليلي", "Dark") : L("نهاري", "Light")) + '</span>';
    themeBtn.setAttribute("aria-label", L(light ? "الوضع الليلي" : "الوضع النهاري",
      light ? "Dark mode" : "Light mode"));
    themeBtn.title = themeBtn.getAttribute("aria-label");
  }

  function btn(extra, label, aria) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "rd-btn" + (extra ? " " + extra : "");
    b.textContent = label;
    if (aria) b.setAttribute("aria-label", aria);
    return b;
  }

  function buildBar() {
    bar = document.createElement("div");
    bar.className = "rd-bar";
    bar.setAttribute("data-no-i18n", "");

    var lbl = document.createElement("span");
    lbl.className = "rd-label";
    lbl.textContent = L("حجم الخط", "Text size");
    bar.appendChild(lbl);

    var g = document.createElement("div");
    g.className = "rd-group";
    minus = btn("", "أ−", L("تصغير الخط", "Smaller text"));
    val = document.createElement("span");
    val.className = "rd-val";
    plus = btn("", "أ+", L("تكبير الخط", "Bigger text"));
    minus.addEventListener("click", function () { setSize(currentSize() - STEP); });
    plus.addEventListener("click", function () { setSize(currentSize() + STEP); });
    g.appendChild(minus);
    g.appendChild(val);
    g.appendChild(plus);
    bar.appendChild(g);

    var tg = document.createElement("div");
    tg.className = "rd-group";
    themeBtn = btn("rd-theme", "", L("الوضع الليلي", "Dark mode"));
    themeBtn.addEventListener("click", function () {
      if (window.toggleTheme) window.toggleTheme();
    });
    tg.appendChild(themeBtn);
    bar.appendChild(tg);

    return bar;
  }

  function placeBar() {
    var bar2 = buildBar();
    var hero = document.querySelector(".lesson-hero");
    if (hero) {
      hero.appendChild(bar2);
    } else {
      var main = document.querySelector("main");
      if (!main) return false;
      var first = main.firstElementChild;
      main.insertBefore(bar2, first || null);
    }
    syncSize();
    syncTheme();
    return true;
  }

  // الشريط يظهر في صفحات القراءة بس: درس أو فهرس دروس
  function isReadingPage() {
    if (document.querySelector(".lesson-hero")) return true;
    if (document.querySelector(".chapters-list")) return true;
    if (document.querySelector("main .body-sec")) return true;
    return false;
  }

  function init() {
    if (isSkipped()) return;
    if (!document.querySelector("main")) return;
    if (!isReadingPage()) return;
    addStyle();
    if (!placeBar()) return;

    window.addEventListener("storage", function (e) {
      if (e.key === "bio.size") syncSize();
      if (e.key === "theme") syncTheme();
    });
    window.addEventListener("site:lang", function () {
      var lbl = bar && bar.querySelector(".rd-label");
      if (lbl) lbl.textContent = L("حجم الخط", "Text size");
      if (minus) minus.setAttribute("aria-label", L("تصغير الخط", "Smaller text"));
      if (plus) plus.setAttribute("aria-label", L("تكبير الخط", "Bigger text"));
      syncTheme();
    });

    // لو الطالب غيّر المظهر من الزر العائم، الشريط يتحدّث معاه
    var origToggle = window.toggleTheme;
    if (typeof origToggle === "function") {
      window.toggleTheme = function () {
        var r = origToggle.apply(this, arguments);
        syncTheme();
        return r;
      };
    }

    window.SiteReading = { setSize: setSize, size: currentSize };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
