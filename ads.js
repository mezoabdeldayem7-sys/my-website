/*!
 * ads.js — محرك الإعلانات الموحد لمنصة مذاكرة
 * يقرأ الإعلانات من Supabase ويعرض كل الأماكن على كل صفحات الموقع:
 *   الرئيسية: home-top / home-middle / home-bottom / home-cards / subject-card:<مادة>
 *   صفحات الدروس: lesson-top / lesson-bottom
 *   صفحات الفهرس وقوائم الدروس: index-after-5
 *   الاختبارات: exams-top
 *   بنوك الأسئلة: bank-sections
 *   كل الصفحات: all-pages / sidebar (كمبيوتر فقط) / floating
 *
 * قواعد ثابتة:
 *  - لا يعطّل الصفحة أبدًا: أي خطأ أو بطء في الشبكة = لا إعلانات، بدون أثر.
 *  - لا يظهر أي إعلان في admin.html.
 *  - لا يغيّر تصميم الصفحة: يستخدم متغيّرات الألوان الموجودة في كل صفحة.
 */
(function () {
  "use strict";

  if (window.SiteAdsEngine) return;
  window.SiteAdsEngine = true;

  /* ---------------- عدّاد المشاهدات (site-analytics.js) ----------------
   * المحرك بيحمّل العدّاد، والعدّاد بيحمّل المحرك في الصفحات اللي مفيهاش
   * theme.js. الحمايتين دول بيمنعوا أي تحميل مكرر. */
  function loadAnalytics() {
    if (window.SiteAnalytics) return;
    if (document.querySelector('script[data-site-analytics]')) return;

    var script = document.createElement("script");
    script.src = "site-analytics.js";
    script.async = true;
    script.setAttribute("data-site-analytics", "1");
    script.onerror = function () {};

    (document.head || document.documentElement).appendChild(script);
  }

  loadAnalytics();

  var CFG = {
    rest: "https://zfxxvxoysxfmpyywtwpv.supabase.co/rest/v1/ads",
    key: "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp",
    timeout: 5000,
    rotate: Number(window.SITE_ADS_ROTATE_MS) > 0 ? Number(window.SITE_ADS_ROTATE_MS) : 12000,
    debug: window.SITE_ADS_DEBUG === true
  };

  /* صفحات المواد: خانة فوق المحتوى وخانة تحته في كل صفحة مادة.
   * نفس نمط الرئيسية: العنصر في الصفحة اسمه ads-<page>-top / ads-<page>-bottom
   * والمكان المحفوظ في قاعدة البيانات اسمه <page>-top / <page>-bottom. */
  var SUBJECT_PAGES = [
    "math", "physics", "chemistry", "arabic", "english", "biology", "history",
    "geography", "geology", "tafsir", "quran", "statistics", "fiqh", "hadith",
    "tawheed", "mirath", "french", "nahw", "adab", "balagha", "inshaa",
    "mutalaa", "sarf", "arabic-aam"
  ];
  var PAGE_PLACEMENTS = [];
  for (var sp = 0; sp < SUBJECT_PAGES.length; sp += 1) {
    PAGE_PLACEMENTS.push(SUBJECT_PAGES[sp] + "-top", SUBJECT_PAGES[sp] + "-bottom");
  }

  function isPagePlacement(placement) {
    return PAGE_PLACEMENTS.indexOf(String(placement || "")) !== -1;
  }

  var HOME_PLACEMENTS = ["home-top", "home-middle", "home-bottom", "home-cards"];
  var ALL_PLACEMENTS = [
    "home-top", "home-middle", "home-bottom", "home-cards", "subject-card",
    "all-pages", "lesson-top", "lesson-bottom", "index-after-5",
    "exams-top", "bank-sections", "sidebar", "floating"
  ].concat(PAGE_PLACEMENTS);
  // إعلان كارت مادة واحدة بيتخزن في نفس عمود placement بالشكل: subject-card:physics
  var SUBJECT_PREFIX = "subject-card:";

  // أقصى عدد مساحات لنفس المكان المتكرر في الصفحة الواحدة
  var MAX_REPEAT_SLOTS = 3;

  /* ---------------- أدوات صغيرة ---------------- */

  function pageFile() {
    var parts = (location.pathname || "/").split("/");
    return (parts[parts.length - 1] || "index.html").toLowerCase();
  }

  function isHomePage() {
    var file = pageFile();
    return file === "" || file === "index.html";
  }

  function isExcludedPage() {
    var file = pageFile();
    if (file === "admin.html" || file === "admin.htm") return true;
    if (document.documentElement.hasAttribute("data-no-ads")) return true;
    if (document.body && document.body.hasAttribute("data-no-ads")) return true;
    return false;
  }

  function warn() {
    if (!CFG.debug) return;
    try {
      console.warn.apply(console, ["[ads]"].concat([].slice.call(arguments)));
    } catch (e) {}
  }

  function sessionGet(key) {
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
  }

  function sessionSet(key, value) {
    try { sessionStorage.setItem(key, value); } catch (e) {}
  }

  function nowMs() {
    return Date.now();
  }

  // تواريخ العرض في قاعدة البيانات من نوع date (بدون وقت):
  // البداية تبدأ من أول اليوم محليًا، والنهاية تنتهي في آخر اليوم محليًا.
  function boundary(value, endOfDay) {
    if (!value) return null;
    var raw = String(value).trim();
    if (!raw) return null;

    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      var parts = raw.split("-");
      var year = Number(parts[0]);
      var month = Number(parts[1]) - 1;
      var day = Number(parts[2]);
      return endOfDay
        ? new Date(year, month, day, 23, 59, 59, 999)
        : new Date(year, month, day, 0, 0, 0, 0);
    }

    var date = new Date(raw);
    return isNaN(date.getTime()) ? null : date;
  }

  function isLive(ad, now) {
    if (!ad) return false;
    if (ad.active !== true) return false;
    if (String(ad.status || "") !== "published") return false;

    var start = boundary(ad.start_at, false);
    if (start && now < start) return false;

    var end = boundary(ad.end_at, true);
    if (end && now > end) return false;

    return true;
  }

  function safeLink(url) {
    if (!url) return "";
    var value = String(url).trim();
    return /^https:\/\//i.test(value) ? value : "";
  }

  function safeImage(url) {
    if (!url) return "";
    var value = String(url).trim();
    return /^https:\/\//i.test(value) ? value : "";
  }

  function listOf(value) {
    if (!value) return null;
    if (Array.isArray(value)) return value.map(function (item) { return String(item).trim(); }).filter(Boolean);
    return String(value).split(",").map(function (item) { return item.trim(); }).filter(Boolean);
  }

  function deviceKind() {
    var width = window.innerWidth || document.documentElement.clientWidth || 0;
    var touch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
    return (width <= 820 || (touch && width <= 1024)) ? "mobile" : "desktop";
  }

  // حقول المرحلة الثانية (أولوية / أجهزة / صفحات) تُقرأ إن وُجدت،
  // وتُتجاهل بهدوء إن لم تكن الأعمدة موجودة بعد في قاعدة البيانات.
  function matchesDevice(ad, kind) {
    var devices = listOf(ad.devices || ad.device || ad.target_device);
    if (!devices || !devices.length) return true;
    if (devices.indexOf("all") !== -1) return true;
    return devices.indexOf(kind) !== -1;
  }

  function matchesPage(ad, file) {
    var pages = listOf(ad.pages || ad.target_pages);
    if (!pages || !pages.length) return true;
    if (pages.indexOf("all") !== -1) return true;
    var bare = file.replace(/\.html?$/i, "");
    for (var i = 0; i < pages.length; i += 1) {
      var candidate = pages[i].replace(/^\/+/, "").replace(/\.html?$/i, "").toLowerCase();
      if (candidate === bare || candidate === file) return true;
    }
    return false;
  }

  function priorityOf(ad) {
    var value = Number(ad.priority);
    return isFinite(value) ? value : 0;
  }

  /* ---------------- التنسيقات ---------------- */

  function addStyles() {
    if (document.getElementById("site-ads-styles")) return;

    var style = document.createElement("style");
    style.id = "site-ads-styles";
    style.textContent = [
      ".site-ads-slot{",
      "  display:block;width:100%;max-width:1120px;margin:22px auto;padding:0 12px;",
      "  box-sizing:border-box;direction:rtl;text-align:right;font-family:inherit;",
      "}",
      ".site-ads-slot[data-state=loading]{min-height:186px}",
      ".site-ads-slot:empty{display:none}",

      ".site-ad-card{",
      "  position:relative;overflow:hidden;border-radius:18px;",
      "  background:var(--panel,var(--surface,#111824));",
      "  border:1px solid var(--border,var(--line,rgba(233,196,106,.22)));",
      "  box-shadow:var(--shadow,0 12px 30px rgba(0,0,0,.22));",
      "  transition:border-color .2s ease,box-shadow .2s ease;",
      "  animation:siteAdIn .28s ease both;",
      "}",
      ".site-ad-card:hover{border-color:var(--gold,#e9c46a)}",
      ".site-ad-card.is-light{background:#fff;border-color:rgba(167,124,30,.26);box-shadow:0 10px 26px rgba(25,30,40,.08)}",

      ".site-ad-link{",
      "  display:grid;grid-template-columns:minmax(0,1fr) minmax(200px,38%);",
      "  align-items:stretch;color:inherit;text-decoration:none;gap:0;",
      "}",
      ".site-ad-link.no-media{grid-template-columns:minmax(0,1fr)}",

      ".site-ad-copy{",
      "  padding:16px 20px 18px;min-width:0;",
      "  display:flex;flex-direction:column;justify-content:center;align-items:flex-start;",
      "}",
      ".site-ad-copy h3{",
      "  margin:0 0 6px;font-size:18px;line-height:1.5;font-weight:800;",
      "  color:var(--gold,#e9c46a);font-family:inherit;",
      "}",
      ".site-ad-card.is-light .site-ad-copy h3{color:#8d6914}",
      ".site-ad-copy p{",
      "  margin:0;font-size:14px;line-height:1.8;",
      "  color:var(--muted,#aeb9c9);font-family:inherit;",
      "  display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden;",
      "}",
      ".site-ad-card.is-light .site-ad-copy p{color:#586579}",

      ".site-ad-media{",
      "  position:relative;background:rgba(0,0,0,.22);",
      "  display:flex;align-items:center;justify-content:center;",
      "}",
      ".site-ad-card.is-light .site-ad-media{background:#f1f3f7}",
      ".site-ad-media img{",
      "  display:block;width:100%;height:100%;min-height:180px;max-height:230px;",
      "  object-fit:contain;",
      "}",

      ".site-ad-tag{",
      "  display:inline-block;margin:0 0 7px;padding:1px 9px;border-radius:999px;",
      "  font-size:11px;line-height:1.9;font-family:inherit;letter-spacing:.2px;",
      "  color:#f6e7bd;background:rgba(233,196,106,.12);",
      "  border:1px solid rgba(233,196,106,.4);",
      "}",
      ".site-ad-card.is-light .site-ad-tag{color:#7d5f16;background:rgba(167,124,30,.12);border-color:rgba(167,124,30,.42)}",

      ".site-ad-close{",
      "  position:absolute;top:8px;left:8px;z-index:4;",
      "  width:30px;height:30px;padding:0;border-radius:50%;cursor:pointer;",
      "  display:flex;align-items:center;justify-content:center;",
      "  border:1px solid rgba(255,255,255,.45);background:rgba(8,11,17,.62);",
      "  color:#fff;font-size:18px;line-height:1;font-family:inherit;",
      "  opacity:.8;transition:opacity .15s ease,background .15s ease;",
      "}",
      ".site-ad-close:hover,.site-ad-close:focus-visible{opacity:1;background:rgba(8,11,17,.92)}",
      ".site-ad-card.is-light .site-ad-close{border-color:rgba(20,26,36,.25);background:rgba(255,255,255,.9);color:#2b3341}",
      ".site-ad-card.is-light .site-ad-close:hover,.site-ad-card.is-light .site-ad-close:focus-visible{background:#fff}",

      "@keyframes siteAdIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}",

      "@media (max-width:760px){",
      "  .site-ads-slot{margin:16px auto;padding:0 10px}",
      "  .site-ads-slot[data-state=loading]{min-height:214px}",
      "  .site-ad-link{grid-template-columns:minmax(0,1fr)}",
      "  .site-ad-media{order:-1}",
      "  .site-ad-media img{height:150px;min-height:0;max-height:150px}",
      "  .site-ad-copy{padding:11px 14px 13px;align-items:stretch}",
      "  .site-ad-copy h3{font-size:15px;margin-bottom:4px}",
      "  .site-ad-copy p{font-size:12.5px;line-height:1.7;-webkit-line-clamp:6}",
      "  .site-ad-tag{font-size:10px;margin-bottom:5px;align-self:flex-start}",
      "  .site-ad-close{top:6px;left:6px;width:32px;height:32px;font-size:19px}",
      "}",

      /* الإعلان العائم */
      "#site-floating-ad{",
      "  position:fixed;z-index:99999;right:22px;bottom:22px;top:auto;left:auto;",
      "  width:min(360px,calc(100vw - 30px));max-height:45vh;overflow:hidden;",
      "  background:var(--panel,#101827);",
      "  border:1px solid rgba(215,173,85,.7);border-radius:16px;",
      "  box-shadow:0 12px 38px rgba(0,0,0,.4);",
      "  direction:rtl;color:var(--text,#fff);font-family:inherit;",
      "  animation:siteAdIn .28s ease both;",
      "}",
      "#site-floating-ad .site-ad-close{top:8px;left:8px}",
      "#site-floating-ad .site-ad-link{display:block;color:inherit;text-decoration:none}",
      "#site-floating-ad .site-ad-media img{",
      "  display:block;width:100%;height:auto;min-height:0;max-height:34vh;object-fit:contain;",
      "}",
      "#site-floating-ad .site-ad-copy{padding:10px 13px 12px;align-items:flex-start}",
      "#site-floating-ad .site-ad-copy h3{margin:0 0 5px;font-size:16px}",
      "#site-floating-ad .site-ad-copy p{font-size:13px;-webkit-line-clamp:3}",
      /* الأماكن الجديدة: مساحات بين عناصر الشبكة والقوائم */
      ".site-ads-slot[data-ad-slot=home-cards],.site-ads-slot[data-ad-slot=index-after-5]{",
      "  grid-column:1/-1;max-width:none;padding:0;margin:16px 0;",
      "}",
      ".site-ads-slot[data-ad-slot=index-after-5]{flex:0 0 100%;width:100%}",
      ".site-ads-slot[data-ad-slot=lesson-top]{margin-top:16px}",
      ".site-ads-slot[data-ad-slot=lesson-bottom]{margin-top:28px;margin-bottom:28px}",
      /* خانات صفحات المواد: بانر فوق المحتوى وبانر تحته */
      ".site-ads-slot[data-ad-scope=subject-page]{max-width:min(1160px,92%);padding:0;margin:24px auto 20px}",
      ".site-ads-slot[data-ad-scope=subject-page][data-ad-slot$='-bottom']{margin:36px auto 30px}",
      ".site-ads-slot[data-ad-slot=exams-top]{margin-top:18px}",
      ".site-ads-slot[data-ad-slot=bank-sections]{margin:26px auto}",
      ".site-ads-slot[data-ad-slot=subject-card]{",
      "  max-width:none;padding:0;margin:12px 0 0;width:100%;flex:0 0 auto;",
      "}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-card{border-radius:13px}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-link{grid-template-columns:minmax(0,1fr)}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-media{order:-1}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-media img{height:96px;min-height:0;max-height:96px}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-copy{padding:8px 11px 10px}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-copy h3{font-size:14px;margin-bottom:3px}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-copy p{font-size:12px;-webkit-line-clamp:2}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-tag{font-size:10px;margin-bottom:4px}",
      ".site-ads-slot[data-ad-slot=subject-card] .site-ad-close{width:26px;height:26px;font-size:16px}",

      /* الشريط الجانبي الثابت (كمبيوتر فقط) */
      "#site-ads-sidebar{",
      "  position:fixed;left:8px;top:92px;z-index:9990;",
      "  width:calc(var(--site-ads-sidebar-w,190px) - 16px);",
      "  direction:rtl;text-align:right;font-family:inherit;",
      "}",
      "#site-ads-sidebar .site-ads-slot{margin:0;padding:0;max-width:none;width:100%}",
      "#site-ads-sidebar .site-ad-link{grid-template-columns:minmax(0,1fr)}",
      "#site-ads-sidebar .site-ad-media{order:-1}",
      "#site-ads-sidebar .site-ad-media img{height:auto;min-height:0;max-height:190px}",
      "#site-ads-sidebar .site-ad-copy{padding:10px 12px 12px}",
      "#site-ads-sidebar .site-ad-copy h3{font-size:14px;margin-bottom:4px}",
      "#site-ads-sidebar .site-ad-copy p{font-size:12px;line-height:1.7;-webkit-line-clamp:4}",
      "#site-ads-sidebar .site-ad-tag{font-size:10px;margin-bottom:5px}",
      "html.site-ads-sidebar-on{padding-left:var(--site-ads-sidebar-w,190px);transition:padding-left .3s ease}",
      "@media (max-width:1100px){",
      "  #site-ads-sidebar{display:none!important}",
      "  html.site-ads-sidebar-on{padding-left:0!important}",
      "}",
      "@media print{",
      "  #site-ads-sidebar{display:none!important}",
      "  html.site-ads-sidebar-on{padding-left:0!important}",
      "}",

      "@media (max-width:760px){",
      "  .site-ads-slot[data-ad-scope=subject-page]{margin:18px auto 14px}",
      "  .site-ads-slot[data-ad-scope=subject-page][data-ad-slot$='-bottom']{margin:28px auto 22px}",
      "}",

      "@media (max-width:680px){",
      "  #site-floating-ad{right:12px;left:12px;bottom:10px;top:auto;width:auto;max-height:34vh}",
      "  #site-floating-ad .site-ad-media img{max-height:22vh}",
      "  #site-floating-ad .site-ad-copy{padding:8px 11px 10px}",
      "  #site-floating-ad .site-ad-copy h3{font-size:14px}",
      "  #site-floating-ad .site-ad-copy p{font-size:12px}",
      "}"
    ].join("\n");

    (document.head || document.documentElement).appendChild(style);
  }

  /* ---------------- بناء بطاقة الإعلان ---------------- */

  /* ---------------- لون البطاقة حسب مظهر الصفحة ---------------- */

  function luminance(color) {
    var match = /rgba?\(([^)]+)\)/.exec(color || "");
    if (!match) return null;
    var parts = match[1].split(",");
    var r = Number(parts[0]);
    var g = Number(parts[1]);
    var b = Number(parts[2]);
    var alpha = parts.length > 3 ? Number(parts[3]) : 1;
    if (!isFinite(r) || !isFinite(g) || !isFinite(b) || alpha === 0) return null;
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  function pageIsLight() {
    var value = null;

    // عنصر مؤقت بياخد لون الخلفية من متغيّرات الصفحة نفسها.
    // بنستخدمه بدل لون body لأن body بيعمل transition وقت تبديل المظهر،
    // فلحظة التبديل بيرجّع اللون القديم.
    if (document.body) {
      var probe = document.createElement("div");
      probe.style.cssText = "position:absolute;left:-9999px;top:0;width:1px;height:1px;" +
        "padding:0;margin:0;border:0;background:var(--bg,transparent);pointer-events:none";
      document.body.appendChild(probe);
      value = luminance(window.getComputedStyle(probe).backgroundColor);
      if (probe.parentNode) probe.parentNode.removeChild(probe);
    }

    if (value === null) {
      var target = document.querySelector("main") || document.body;
      if (target) value = luminance(window.getComputedStyle(target).backgroundColor);
    }

    if (value === null && document.body) {
      value = luminance(window.getComputedStyle(document.body).backgroundColor);
    }

    if (value === null) return false;
    return value > 0.55;
  }

  function applyTone(card) {
    if (!card) return;
    var light = pageIsLight();
    if (CFG.debug) {
      try {
        console.warn("[ads] tone", light, document.body ? document.body.className : "no-body",
          window.getComputedStyle(document.body).backgroundColor);
      } catch (e) {}
    }
    card.classList.toggle("is-light", light);
  }

  function refreshTones() {
    var cards = document.querySelectorAll(".site-ad-card");
    for (var i = 0; i < cards.length; i += 1) applyTone(cards[i]);
  }

  // بعد ما المتصفح يحسب ستايل الصفحة (بعد تبديل المظهر) نضبط لون البطاقة
  function scheduleToneRefresh() {
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(refreshTones);
      });
    } else {
      setTimeout(refreshTones, 16);
    }
    // تبديل المظهر في بعض الصفحات بيعمل حركة انتقالية على لون الخلفية
    setTimeout(refreshTones, 500);
  }

  // تغيير المظهر بعد تحميل الإعلانات (زر الوضع الفاتح) يحدّث شكل البطاقة
  function watchTheme() {
    if (!window.MutationObserver || !document.body) return;
    var observer = new MutationObserver(refreshTones);
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------------- قياس الظهور والضغط ----------------
   * الظهور بيتحسب لما الإعلان يبان فعلاً في الشاشة (مش بمجرد تحميله). */
  var impressionObserver = null;
  var countedImpressions = {};

  function track(kind, adId) {
    try {
      var api = window.SiteAnalytics;
      if (api && typeof api[kind] === "function") api[kind](adId);
    } catch (e) {}
  }

  function watchImpression(card, adId) {
    if (!adId) return;

    if (!("IntersectionObserver" in window)) {
      if (!countedImpressions[String(adId)]) {
        countedImpressions[String(adId)] = true;
        track("impression", adId);
      }
      return;
    }

    if (!impressionObserver) {
      impressionObserver = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i += 1) {
          var entry = entries[i];
          if (!entry.isIntersecting) continue;
          if (document.hidden) continue;

          var id = entry.target.getAttribute("data-ad-id");
          if (!id || countedImpressions[id]) continue;

          countedImpressions[id] = true;
          impressionObserver.unobserve(entry.target);
          track("impression", id);
        }
      }, { threshold: 0.5 });
    }

    impressionObserver.observe(card);
  }

  function buildCard(ad, placement) {
    var card = document.createElement("article");
    card.className = "site-ad-card";
    if (ad && ad.id !== undefined && ad.id !== null) card.setAttribute("data-ad-id", String(ad.id));

    var href = safeLink(ad.link_url);
    var wrapper = document.createElement(href ? "a" : "div");
    wrapper.className = "site-ad-link";

    if (href) {
      wrapper.href = href;
      wrapper.target = "_blank";
      wrapper.rel = "noopener noreferrer";
      wrapper.addEventListener("click", function () {
        track("click", ad.id);
      });
    }

    var copy = document.createElement("div");
    copy.className = "site-ad-copy";

    var tag = document.createElement("span");
    tag.className = "site-ad-tag";
    tag.textContent = "إعلان";
    copy.appendChild(tag);

    if (ad.title) {
      var title = document.createElement("h3");
      title.textContent = String(ad.title);
      copy.appendChild(title);
    }

    if (ad.description) {
      var description = document.createElement("p");
      description.textContent = String(ad.description);
      copy.appendChild(description);
    }

    wrapper.appendChild(copy);

    var image = safeImage(ad.image_url);
    if (image) {
      var media = document.createElement("div");
      media.className = "site-ad-media";

      var img = document.createElement("img");
      img.src = image;
      img.alt = ad.title ? String(ad.title) : "إعلان";
      img.loading = "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      // لو الصورة مش موجودة أو الرابط بايظ: البطاقة تفضل نصية بدون فراغ
      img.addEventListener("error", function () {
        media.remove();
        wrapper.classList.add("no-media");
      });

      media.appendChild(img);
      wrapper.appendChild(media);
    } else {
      wrapper.classList.add("no-media");
    }

    card.appendChild(wrapper);

    var close = document.createElement("button");
    close.type = "button";
    close.className = "site-ad-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "إغلاق الإعلان");
    close.title = "إغلاق الإعلان";
    close.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      closeSlot(placement);
    });
    card.appendChild(close);

    applyTone(card);

    return card;
  }

  /* ---------------- أماكن العرض ---------------- */

  function findMain() {
    return document.querySelector("main") || document.querySelector('[role="main"]');
  }

  function isHeroLike(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.tagName === "HEADER") return true;
    var cls = " " + (node.className || "") + " ";
    return / hero |hero-|banner|page-head|hero\b/.test(cls) || node.classList.contains("hero");
  }

  function makeSlot(placement) {
    var slot = document.createElement("div");
    slot.className = "site-ads-slot";
    slot.setAttribute("data-ad-slot", placement);
    slot.setAttribute("data-state", "loading");
    slot.setAttribute("role", "complementary");
    slot.setAttribute("aria-label", "إعلان");
    return slot;
  }

  /* ---------------- نوع الصفحة ----------------
   * كل مكان جديد بيظهر في نوع الصفحة اللي يخصه بس، ومش بيظهر خالص
   * في صفحة تانية (زي sidebar على الموبايل أو bank-sections في درس). */

  function bareName() {
    return pageFile().replace(/\.html?$/i, "");
  }

  function isExamPage() {
    var name = bareName();
    if (name === "exams" || name === "exam") return true;
    if (/^exam-ch\d+$/.test(name)) return true;
    if (/(^|-)exams$/.test(name)) return true;
    if (/-exam(-\d+)?$/.test(name)) return true;
    return false;
  }

  function isBankPage() {
    var name = bareName();
    return /(^|-)question-bank$/.test(name) || /-bank$/.test(name);
  }

  // صفحات تفاعلية واسعة (معامل ومصحف): الشريط الجانبي بيعطّل مساحتها
  function isLabPage() {
    var name = bareName();
    return name === "lab" || name === "lap" || name === "lab-modern" ||
      name === "biology-lab" || name === "mushaf";
  }

  function hasLessonMarkup() {
    var root = findMain() || document.body;
    if (!root) return false;
    if (root.querySelector(".lesson-hero")) return true;
    if (root.querySelector("[data-lesson-lang]")) return true;
    if (root.querySelectorAll(".body-sec").length >= 2) return true;
    if (root.querySelectorAll(".lesson-section").length >= 2) return true;
    return false;
  }

  function looksLikeLessonName() {
    return /(-l\d+$|-l\d+-(summary|map|questions)$|-explained$|-summary$|^lesson\d+$|^ch\d+$|^unit\d+$)/.test(bareName());
  }

  function isLessonPage() {
    if (isHomePage() || isExamPage() || isBankPage()) return false;
    if (hasLessonMarkup()) return true;
    return looksLikeLessonName();
  }

  // حاويات قوائم الدروس: عنصر فيه ٥ عناصر أو أكتر، كل واحد فيهم فيه لينك صفحة
  function listContainers() {
    var root = findMain() || document.body;
    if (!root) return [];
    var found = [];
    var nodes = root.querySelectorAll("div, ul, ol, section, article");
    for (var i = 0; i < nodes.length; i += 1) {
      var node = nodes[i];
      if (node.closest("nav")) continue;
      var kids = node.children;
      if (kids.length < 5) continue;
      var count = 0;
      for (var j = 0; j < kids.length; j += 1) {
        if (kids[j].querySelector('a[href$=".html"], a[href*=".html#"], a[href*=".html?"]')) count += 1;
      }
      if (count >= 5) found.push({ node: node, count: count });
    }
    found.sort(function (a, b) { return b.count - a.count; });
    return found;
  }

  function isListPage() {
    if (isHomePage() || isExamPage() || isBankPage() || isLessonPage()) return false;
    return listContainers().length > 0;
  }

  function pageKind() {
    if (isHomePage()) return "home";
    if (isExamPage()) return "exams";
    if (isBankPage()) return "bank";
    if (isLessonPage()) return "lesson";
    if (isListPage()) return "list";
    return "other";
  }

  /* ---------------- مكان كل مساحة في الصفحة ---------------- */

  function placeSlot(slot, placement) {
    var main = findMain();
    var footer = document.querySelector("footer");

    if (placement === "all-pages") {
      if (!main) {
        if (footer && footer.parentNode) footer.parentNode.insertBefore(slot, footer);
        else (document.body || document.documentElement).appendChild(slot);
        return;
      }
      var first = main.firstElementChild;
      if (isHeroLike(first) && first.nextSibling) {
        main.insertBefore(slot, first.nextSibling);
      } else {
        main.insertBefore(slot, main.firstChild);
      }
      return;
    }

    if (placement === "home-top") {
      if (!main) {
        (document.body || document.documentElement).insertBefore(slot, document.body.firstChild);
        return;
      }
      var hero = main.querySelector(":scope > .hero, :scope > section.hero, :scope > header");
      if (hero && hero.parentNode) hero.parentNode.insertBefore(slot, hero.nextSibling);
      else main.insertBefore(slot, main.firstChild);
      return;
    }

    if (placement === "home-middle") {
      if (!main) {
        (document.body || document.documentElement).appendChild(slot);
        return;
      }
      var anchor = document.getElementById("subjects") ||
        main.querySelector(":scope > section:nth-of-type(2)");
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(slot, anchor.nextSibling);
      else main.appendChild(slot);
      return;
    }

    /* بين كروت المواد في الرئيسية: بعد الصف الثاني من الكروت */
    if (placement === "home-cards") {
      var grid = document.querySelector(".subject-cards") ||
        document.querySelector("#subjects .cards");
      if (grid) {
        var cols = gridColumns(grid);
        var after = grid.children[Math.min(2 * cols, grid.children.length) - 1];
        if (after && after.nextSibling) grid.insertBefore(slot, after.nextSibling);
        else grid.appendChild(slot);
        return;
      }
      // مفيش شبكة كروت في الصفحة: يرجع لسلوك أسفل الصفحة
    }

    /* أعلى صفحة الدرس: تحت العنوان مباشرة */
    if (placement === "lesson-top") {
      if (!main) {
        (document.body || document.documentElement).insertBefore(slot, document.body.firstChild);
        return;
      }
      var head = main.firstElementChild;
      var isTitle = head && (head.tagName === "H1" || head.tagName === "HEADER" ||
        head.classList.contains("lesson-hero") || head.classList.contains("hero") ||
        !!head.querySelector("h1"));
      if (isTitle) main.insertBefore(slot, head.nextSibling);
      else main.insertBefore(slot, main.firstChild);
      return;
    }

    /* آخر صفحة الدرس: قبل الفوتر */
    if (placement === "lesson-bottom") {
      if (main) { main.appendChild(slot); return; }
      if (footer && footer.parentNode) { footer.parentNode.insertBefore(slot, footer); return; }
      (document.body || document.documentElement).appendChild(slot);
      return;
    }

    /* أعلى صفحة الاختبارات: أول المحتوى تحت العنوان */
    if (placement === "exams-top") {
      if (main) { main.insertBefore(slot, main.firstChild); return; }
      if (footer && footer.parentNode) { footer.parentNode.insertBefore(slot, footer); return; }
      (document.body || document.documentElement).appendChild(slot);
      return;
    }

    /* خانات صفحات المواد: فوق المحتوى (تحت عنوان الصفحة) أو تحت المحتوى (قبل الفوتر).
     * العنصر موجود في الصفحة نفسها، وده احتياطي لو الصفحة ناقصها العنصر. */
    if (isPagePlacement(placement)) {
      var host = findMain();
      if (!host) {
        (document.body || document.documentElement).appendChild(slot);
        return;
      }
      if (/-top$/.test(placement)) {
        var lead = host.firstElementChild;
        var leadIsHead = lead && (lead.classList.contains("hero") ||
          lead.classList.contains("lesson-hero") || lead.tagName === "HEADER" || lead.tagName === "H1");
        if (leadIsHead && lead.nextSibling) host.insertBefore(slot, lead.nextSibling);
        else host.insertBefore(slot, host.firstChild);
      } else {
        host.appendChild(slot);
      }
      return;
    }

    // home-bottom (وباقي الأماكن اللي ملهاش موضع خاص)
    if (footer && footer.parentNode) footer.parentNode.insertBefore(slot, footer);
    else if (main) main.appendChild(slot);
    else (document.body || document.documentElement).appendChild(slot);
  }

  function gridColumns(grid) {
    var count = 1;
    try {
      var cols = window.getComputedStyle(grid).gridTemplateColumns || "";
      var parts = cols.split(/\s+/).filter(Boolean);
      if (parts.length) count = parts.length;
    } catch (e) {}
    return Math.max(1, count);
  }

  /* ---------------- المساحات ---------------- */

  function slotsOf(placement) {
    var nodes = document.querySelectorAll('[data-ad-slot="' + placement + '"]');
    var out = [];
    for (var i = 0; i < nodes.length; i += 1) out.push(nodes[i]);
    var legacy = document.getElementById("ads-" + placement);
    if (legacy && out.indexOf(legacy) === -1) out.push(legacy);
    return out;
  }

  function existingSlot(placement) {
    var list = slotsOf(placement);
    return list.length ? list[0] : null;
  }

  function getSlot(placement) {
    var slot = existingSlot(placement);
    if (slot) {
      slot.classList.add("site-ads-slot");
      if (!slot.getAttribute("data-ad-slot")) slot.setAttribute("data-ad-slot", placement);
      if (!slot.getAttribute("data-state")) slot.setAttribute("data-state", "loading");
    } else {
      slot = makeSlot(placement);
      placeSlot(slot, placement);
    }
    // خانات صفحات المواد ليها مسافاتها الخاصة (شكل بانر فوق/تحت المحتوى)
    if (isPagePlacement(placement)) slot.setAttribute("data-ad-scope", "subject-page");
    return slot;
  }

  function removeSlot(placement) {
    var list = slotsOf(placement);
    for (var i = 0; i < list.length; i += 1) {
      var slot = list[i];
      if (slot.__timer) clearInterval(slot.__timer);
      if (slot.parentNode) slot.parentNode.removeChild(slot);
      else slot.remove();
    }
  }

  function closeSlot(placement) {
    sessionSet("site-ad-slot-closed:" + placement, "1");
    if (placement === "floating") {
      sessionSet("site-floating-ad-dismissed", "1");
      var floating = document.getElementById("site-floating-ad");
      if (floating) {
        if (floating.__timer) clearInterval(floating.__timer);
        if (floating.parentNode) floating.parentNode.removeChild(floating);
        else floating.remove();
      }
      return;
    }
    if (placement === "sidebar") {
      removeSidebar();
      return;
    }
    removeSlot(placement);
  }

  function slotClosed(placement) {
    if (sessionGet("site-ad-slot-closed:" + placement) === "1") return true;
    if (placement === "floating" && sessionGet("site-floating-ad-dismissed") === "1") return true;
    return false;
  }

  /* ---------------- الرسم ---------------- */

  function paint(slot, placement, ad, animate) {
    while (slot.firstChild) slot.removeChild(slot.firstChild);
    var card = buildCard(ad, placement);
    if (animate) {
      card.style.animation = "none";
      // إعادة تشغيل حركة الظهور عند التبديل
      void card.offsetWidth;
      card.style.animation = "";
    }
    slot.appendChild(card);
    slot.setAttribute("data-state", "ready");
    watchImpression(card, ad && ad.id);
    scheduleToneRefresh();
  }

  function rotateSlot(slot, placement) {
    if (!slot.__ads || slot.__ads.length < 2) return;
    if (slot.__timer) clearInterval(slot.__timer);
    slot.__timer = setInterval(function () {
      if (document.hidden) return;
      var box = slot.getBoundingClientRect();
      if (box.bottom < -40 || box.top > (window.innerHeight || 0) + 40) return;
      slot.__index = (slot.__index + 1) % slot.__ads.length;
      paint(slot, placement, slot.__ads[slot.__index], true);
    }, CFG.rotate);
  }

  function mountSlot(slot, placement, ads) {
    if (!slot) return;
    slot.__ads = ads.slice();
    slot.__index = 0;
    paint(slot, placement, slot.__ads[0], false);
    rotateSlot(slot, placement);
  }

  function mount(placement, ads) {
    var slot = getSlot(placement);
    if (!slot) return;
    mountSlot(slot, placement, ads);
  }

  // على الشاشات الصغيرة: لو في إعلان داخل الصفحة ظاهر فعلاً،
  // منعرضش الإعلان العائم في نفس الشاشة (الاتنين مع بعض بيبقوا كتير).
  function suppressFloatingOnSmallScreen() {
    if ((window.innerWidth || document.documentElement.clientWidth || 0) > 680) return false;

    var slots = document.querySelectorAll(".site-ads-slot");
    for (var i = 0; i < slots.length; i += 1) {
      if (slots[i].querySelector(".site-ad-card")) return true;
    }
    return false;
  }

  function mountFloating(ads) {
    if (document.getElementById("site-floating-ad")) return;
    var slot = document.createElement("aside");
    slot.id = "site-floating-ad";
    slot.setAttribute("aria-label", "إعلان عائم");
    document.body.appendChild(slot);
    mountSlot(slot, "floating", ads);
  }

  /* ---------------- إعلان داخل كارت مادة واحدة ----------------
   * الإعلان بيتحدد في لوحة الأدمن بمادة واحدة (فيزياء، كيمياء، أحياء ...)،
   * وبيظهر جنب كارت المادة دي في الصفحة الرئيسية بس. */

  function subjectKeyOf(placement) {
    var raw = String(placement || "");
    if (raw.indexOf(SUBJECT_PREFIX) !== 0) return "";
    var key = raw.slice(SUBJECT_PREFIX.length).trim().toLowerCase();
    return /^[a-z0-9-]{2,40}$/.test(key) ? key : "";
  }

  function findSubjectCard(key) {
    if (!key) return null;
    var link = document.querySelector('.subject-card a[href="' + key + '.html"], .subject-card a[href$="/' + key + '.html"]');
    if (link) {
      var card = link.closest ? link.closest(".subject-card") : null;
      if (card) return card;
    }
    var cards = document.querySelectorAll(".subject-card");
    for (var i = 0; i < cards.length; i += 1) {
      if (String(cards[i].getAttribute("data-subject") || "").toLowerCase() === key) return cards[i];
    }
    return null;
  }

  function mountSubjectCards(ads) {
    removeSlot("subject-card");
    var byKey = {};
    for (var i = 0; i < ads.length; i += 1) {
      var key = subjectKeyOf(ads[i].placement);
      if (!key) continue;
      if (!byKey[key]) byKey[key] = [];
      byKey[key].push(ads[i]);
    }

    Object.keys(byKey).forEach(function (key) {
      var card = findSubjectCard(key);
      if (!card || !card.parentNode) return;
      var slot = makeSlot("subject-card");
      slot.setAttribute("data-ad-subject", key);
      // جوه الكارت نفسه: مبيغيّرش ترتيب صفوف الكروت
      card.appendChild(slot);
      mountSlot(slot, "subject-card", byKey[key]);
    });
  }

  /* ---------------- الأماكن المتكررة ---------------- */

  // صفحات الفهرس: مساحة بعد كل ٥ دروس (بحد أقصى ٣ مساحات في الصفحة)
  function mountIndexAfter5(ads) {
    removeSlot("index-after-5");
    var containers = listContainers();
    if (!containers.length) return;

    var made = 0;
    for (var c = 0; c < containers.length && made < MAX_REPEAT_SLOTS; c += 1) {
      var container = containers[c].node;
      var kids = [].slice.call(container.children);
      for (var k = 4; k < kids.length && made < MAX_REPEAT_SLOTS; k += 5) {
        var after = kids[k];
        if (!after || !after.parentNode) continue;
        var slot = makeSlot("index-after-5");
        made += 1;
        slot.setAttribute("data-ad-slot-index", String(made));
        after.parentNode.insertBefore(slot, after.nextSibling);
        mountSlot(slot, "index-after-5", ads);
      }
    }
  }

  // أقسام الصفحة المباشرة (بنوك الأسئلة): بعد أول قسم وبعد كل قسمين
  function topSections(root) {
    if (!root) return [];
    var all = root.querySelectorAll("section");
    var out = [];
    for (var i = 0; i < all.length; i += 1) {
      var section = all[i];
      if (section.parentElement && section.parentElement.closest("section")) continue;
      out.push(section);
    }
    return out;
  }

  function mountBankSections(ads) {
    removeSlot("bank-sections");
    var main = findMain();
    if (!main) return;
    var sections = topSections(main);
    if (!sections.length) return;

    var made = 0;
    for (var i = 0; i < sections.length && made < MAX_REPEAT_SLOTS; i += 1) {
      if (i !== 0 && i % 2 !== 0) continue;
      var section = sections[i];
      if (!section.parentNode) continue;
      var slot = makeSlot("bank-sections");
      made += 1;
      slot.setAttribute("data-ad-slot-index", String(made));
      section.parentNode.insertBefore(slot, section.nextSibling);
      mountSlot(slot, "bank-sections", ads);
    }
  }

  /* ---------------- الشريط الجانبي (كمبيوتر فقط) ---------------- */

  function sidebarAllowed() {
    if ((window.innerWidth || document.documentElement.clientWidth || 0) < 1101) return false;
    if (isLabPage()) return false;
    if (document.documentElement.hasAttribute("data-no-sidebar-ads")) return false;
    return true;
  }

  function sidebarWidth() {
    var width = window.innerWidth || 0;
    if (width >= 1600) return 200;
    if (width >= 1300) return 184;
    return 168;
  }

  function removeSidebar() {
    var rail = document.getElementById("site-ads-sidebar");
    if (rail) {
      var slot = rail.querySelector(".site-ads-slot");
      if (slot && slot.__timer) clearInterval(slot.__timer);
      if (rail.parentNode) rail.parentNode.removeChild(rail);
      else rail.remove();
    }
    document.documentElement.classList.remove("site-ads-sidebar-on");
    document.documentElement.style.removeProperty("--site-ads-sidebar-w");
  }

  function mountSidebar(ads) {
    if (!sidebarAllowed()) {
      removeSidebar();
      return;
    }
    var rail = document.getElementById("site-ads-sidebar");
    var slot;
    if (!rail) {
      rail = document.createElement("aside");
      rail.id = "site-ads-sidebar";
      rail.setAttribute("aria-label", "إعلان جانبي");
      slot = makeSlot("sidebar");
      rail.appendChild(slot);
      document.body.appendChild(rail);
    } else {
      slot = rail.querySelector(".site-ads-slot") || makeSlot("sidebar");
      if (!slot.parentNode) rail.appendChild(slot);
    }

    document.documentElement.style.setProperty("--site-ads-sidebar-w", sidebarWidth() + "px");
    document.documentElement.classList.add("site-ads-sidebar-on");

    mountSlot(slot, "sidebar", ads);
  }

  /* ---------------- التشغيل ---------------- */

  var started = false;

  function wantedPlacements() {
    var kind = pageKind();
    var list;

    if (kind === "home") {
      list = ["home-top", "home-middle", "home-bottom", "home-cards", "subject-card"];
    } else {
      list = ["all-pages"];
      if (kind === "lesson") list = list.concat(["lesson-top", "lesson-bottom"]);
      else if (kind === "exams") list.push("exams-top");
      else if (kind === "bank") list.push("bank-sections");
      else if (kind === "list") list.push("index-after-5");
    }

    // صفحة مادة: خانتين بس بتاعتها (فوق المحتوى وتحت المحتوى)
    var page = bareName();
    if (SUBJECT_PAGES.indexOf(page) !== -1) {
      list.push(page + "-top", page + "-bottom");
    }

    list.push("sidebar");
    list.push("floating");
    return list;
  }

  /* ==========================================================
     العروض (بانر ترويجي متحكم فيه من لوحة الأدمن)
     - العرض سطر في نفس جدول ads، وplacemant بتاعه بيبدأ بـ "offer:"
       وبعده الصفحات المختارة: all / home / lesson / banks / exams
       أو اسم صفحة زي lesson3-explained.
     - محرك الإعلانات العادي بيتجاهل أي placement مش معروف، فمفيش تعارض.
     - بيختفي لوحده بعد تاريخ النهاية، وبيظهر أكتر من عرض في نفس الوقت
       (بيتبدلوا لوحدهم كل شوية)، والطالب يقدر يقفل.
     ========================================================== */
  var OFFER_PREFIX = "offer:";
  var OFFER_MS = 8000;
  var offerTimer = null;

  function offerEsc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function offerTokens(ad) {
    var raw = String((ad && ad.placement) || "");
    if (raw.indexOf(OFFER_PREFIX) !== 0) return null;
    return listOf(raw.slice(OFFER_PREFIX.length)) || [];
  }

  function isOffer(ad) {
    return offerTokens(ad) !== null;
  }

  function offerOnPage(ad, file) {
    var tokens = offerTokens(ad);
    if (!tokens || !tokens.length) return false;
    var kind = pageKind();
    var bare = String(file || "").replace(/\.html?$/i, "").toLowerCase();
    for (var i = 0; i < tokens.length; i += 1) {
      var t = String(tokens[i] || "").toLowerCase().replace(/^\/+/, "").replace(/\.html?$/i, "");
      if (!t) continue;
      if (t === "all") return true;
      if (t === "home" && kind === "home") return true;
      if (t === "lesson" && kind === "lesson") return true;
      if (t === "exams" && (kind === "exams" || bare.indexOf("exam") !== -1)) return true;
      if (t === "banks" && (kind === "bank" || /question-bank$/.test(bare) || bare === "nusus-appendix")) return true;
      if (t === bare) return true;
    }
    return false;
  }

  function offerClosed(id) {
    return sessionGet("mzk-offer-closed:" + id) === "1";
  }

  function addOfferStyles() {
    if (document.getElementById("mzk-offer-styles")) return;
    var style = document.createElement("style");
    style.id = "mzk-offer-styles";
    style.textContent = [
      ".mzk-offers{display:block;width:100%;max-width:1120px;margin:16px auto 0;padding:0 12px;box-sizing:border-box;direction:rtl;text-align:right;font-family:inherit}",
      ".mzk-offer{position:relative;border:1px solid rgba(233,196,106,.45);border-radius:18px;overflow:hidden;background:linear-gradient(135deg,rgba(233,196,106,.16),rgba(233,196,106,.04));box-shadow:0 10px 26px rgba(0,0,0,.12)}",
      ".mzk-offer+.mzk-offer{margin-top:10px}",
      ".mzk-offer-in{display:flex;align-items:center;gap:14px;padding:14px 16px 14px 46px}",
      ".mzk-offer-img{flex:none;width:118px;height:118px;border-radius:14px;object-fit:cover;display:block;border:1px solid rgba(233,196,106,.3)}",
      ".mzk-offer-txt{min-width:0;flex:1}",
      ".mzk-offer-tag{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.4px;color:#141008;background:linear-gradient(135deg,#e9c46a,#d9a441);padding:2px 9px;border-radius:20px;margin-bottom:6px}",
      ".mzk-offer-txt h3{margin:0 0 4px;font-size:17px;line-height:1.55;color:inherit}",
      ".mzk-offer-txt p{margin:0;font-size:13.5px;line-height:1.85;opacity:.86}",
      ".mzk-offer-cta{display:inline-flex;align-items:center;justify-content:center;gap:6px;margin-top:10px;padding:9px 18px;border-radius:12px;background:linear-gradient(135deg,#e9c46a,#d9a441);color:#141008;font-weight:800;font-size:13.5px;text-decoration:none;border:0}",
      ".mzk-offer-x{position:absolute;top:9px;left:9px;width:30px;height:30px;border-radius:50%;border:1px solid rgba(233,196,106,.35);background:rgba(11,18,32,.55);color:#fff;font-size:14px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0}",
      ".mzk-offer-dots{display:flex;gap:7px;align-items:center;justify-content:center;margin-top:8px}",
      ".mzk-offer-dot{width:8px;height:8px;border-radius:50%;background:rgba(233,196,106,.35);border:0;padding:0;cursor:pointer}",
      ".mzk-offer-dot.on{background:#e9c46a}",
      "@media(max-width:560px){",
      "  .mzk-offers{margin-top:10px;padding:0 10px}",
      "  .mzk-offer-in{flex-direction:column;align-items:stretch;gap:10px;padding:12px}",
      "  .mzk-offer-img{width:100%;height:148px;border-radius:12px}",
      "  .mzk-offer-txt h3{font-size:16px}",
      "  .mzk-offer-cta{width:100%;margin-top:12px;padding:11px 14px}",
      "  .mzk-offer-x{top:8px;left:8px}",
      "}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(style);
  }

  function offerHost() {
    var host = document.getElementById("mzk-offers-host");
    if (host) return host;
    host = document.createElement("div");
    host.id = "mzk-offers-host";
    host.className = "mzk-offers";
    host.setAttribute("role", "region");
    host.setAttribute("aria-label", "عرض");
    var main = findMain();
    if (main) main.insertBefore(host, main.firstChild);
    else {
      var body = document.body || document.documentElement;
      body.insertBefore(host, body.firstChild);
    }
    return host;
  }

  function offerCard(ad) {
    var card = document.createElement("div");
    card.className = "mzk-offer";
    card.setAttribute("data-offer-id", String(ad.id || ""));
    var image = safeImage(ad.image_url);
    var link = safeLink(ad.link_url);
    var title = String(ad.title || "").trim();
    var text = String(ad.description || "").trim();
    card.innerHTML =
      '<button class="mzk-offer-x" type="button" aria-label="إغلاق العرض">✕</button>' +
      '<div class="mzk-offer-in">' +
        (image ? '<img class="mzk-offer-img" alt="" loading="lazy" src="' + offerEsc(image) + '">' : "") +
        '<div class="mzk-offer-txt">' +
          '<span class="mzk-offer-tag">عرض</span>' +
          (title ? "<h3>" + offerEsc(title) + "</h3>" : "") +
          (text ? "<p>" + offerEsc(text) + "</p>" : "") +
          (link ? '<a class="mzk-offer-cta" href="' + offerEsc(link) + '" target="_blank" rel="noopener">اعرف أكتر</a>' : "") +
        "</div>" +
      "</div>";
    return card;
  }

  function renderOffers(rows, now, file) {
    var offers = (rows || []).filter(function (ad) {
      return isOffer(ad) && isLive(ad, now) && matchesDevice(ad, deviceKind()) && offerOnPage(ad, file);
    });

    var existing = document.getElementById("mzk-offers-host");
    if (!offers.length) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }

    offers = offers.filter(function (ad) { return !offerClosed(ad.id); });
    if (!offers.length) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }

    offers.sort(function (a, b) {
      var da = boundary(a.start_at, false), db = boundary(b.start_at, false);
      return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
    });

    addOfferStyles();
    var host = offerHost();
    host.innerHTML = "";

    var cards = [];
    offers.forEach(function (ad) {
      var card = offerCard(ad);
      var btn = card.querySelector(".mzk-offer-x");
      if (btn) {
        btn.addEventListener("click", function () {
          sessionSet("mzk-offer-closed:" + ad.id, "1");
          card.parentNode && card.parentNode.removeChild(card);
          var left = host.querySelectorAll(".mzk-offer");
          if (!left.length && host.parentNode) { host.parentNode.removeChild(host); return; }
          refreshDots(host);
          showOffer(host, 0);
          restartOfferTimer(host);
        });
      }
      host.appendChild(card);
      cards.push(card);
    });

    refreshDots(host);
    showOffer(host, 0);
    restartOfferTimer(host);
  }

  /* النقاط تحت البانر: بتتبني من جديد بعد أي إغلاق */
  function refreshDots(host) {
    var old = host.querySelector(".mzk-offer-dots");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var cards = host.querySelectorAll(".mzk-offer");
    if (cards.length < 2) return;
    var dots = document.createElement("div");
    dots.className = "mzk-offer-dots";
    for (var i = 0; i < cards.length; i += 1) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "mzk-offer-dot" + (i === 0 ? " on" : "");
      dot.setAttribute("aria-label", "العرض " + (i + 1));
      dot.setAttribute("data-dot", String(i));
      dots.appendChild(dot);
    }
    dots.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || target.getAttribute("data-dot") === null) return;
      showOffer(host, Number(target.getAttribute("data-dot")));
      restartOfferTimer(host);
    });
    host.appendChild(dots);
  }

  function showOffer(host, index) {
    var cards = host.querySelectorAll(".mzk-offer");
    if (!cards.length) return;
    var at = Math.max(0, Math.min(index, cards.length - 1));
    for (var i = 0; i < cards.length; i += 1) {
      cards[i].style.display = i === at ? "" : "none";
    }
    var dots = host.querySelectorAll(".mzk-offer-dot");
    for (var j = 0; j < dots.length; j += 1) {
      dots[j].className = "mzk-offer-dot" + (j === at ? " on" : "");
    }
    host.setAttribute("data-current", String(at));
  }

  function restartOfferTimer(host) {
    if (offerTimer) { clearInterval(offerTimer); offerTimer = null; }
    if (host.querySelectorAll(".mzk-offer").length < 2) return;
    offerTimer = setInterval(function () {
      var cards = host.querySelectorAll(".mzk-offer");
      if (cards.length < 2) { clearInterval(offerTimer); offerTimer = null; return; }
      var current = Number(host.getAttribute("data-current") || 0);
      showOffer(host, (current + 1) % cards.length);
    }, OFFER_MS);
  }

  /* معاينة من غير نشر: بتتنادى من صفحة الأدمن أو من أي مكان */
  function previewOffer(ad) {
    var fake = {
      id: "preview",
      placement: "offer:all",
      title: ad && ad.title,
      description: ad && ad.description,
      image_url: ad && ad.image_url,
      link_url: ad && ad.link_url
    };
    addOfferStyles();
    var old = document.getElementById("mzk-offers-host");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var host = offerHost();
    host.innerHTML = "";
    host.appendChild(offerCard(fake));
    var btn = host.querySelector(".mzk-offer-x");
    if (btn) btn.addEventListener("click", function () {
      if (host.parentNode) host.parentNode.removeChild(host);
    });
    return true;
  }

  window.SiteOffers = { preview: previewOffer, isOffer: isOffer };

  function start(rows) {
    if (started) return;
    started = true;

    var now = new Date(nowMs());
    var kind = deviceKind();
    var file = pageFile();

    var live = (rows || []).filter(function (ad) {
      return isLive(ad, now) && matchesDevice(ad, kind) && matchesPage(ad, file);
    });

    live.sort(function (a, b) {
      return priorityOf(b) - priorityOf(a);
    });

    var wanted = wantedPlacements();

    ALL_PLACEMENTS.forEach(function (placement) {
      if (placement === "subject-card") {
        var cardAds = live.filter(function (ad) { return !!subjectKeyOf(ad.placement); });
        if (wanted.indexOf("subject-card") === -1 || !cardAds.length || slotClosed("subject-card")) {
          if (slotsOf("subject-card").length) removeSlot("subject-card");
          return;
        }
        mountSubjectCards(cardAds);
        return;
      }

      var list = live.filter(function (ad) { return String(ad.placement || "") === placement; });
      var needed = wanted.indexOf(placement) !== -1;

      if (!needed || !list.length || slotClosed(placement)) {
        // لا شيء ليُعرض: نزيل أي مساحة محفوظة أو هيكل محجوز حتى لا يبقى فراغ
        if (placement === "sidebar") removeSidebar();
        else if (slotsOf(placement).length) removeSlot(placement);
        return;
      }

      if (placement === "floating") {
        if (!suppressFloatingOnSmallScreen()) mountFloating(list);
        return;
      }
      if (placement === "sidebar") { mountSidebar(list); return; }
      if (placement === "index-after-5") { mountIndexAfter5(list); return; }
      if (placement === "bank-sections") { mountBankSections(list); return; }

      mount(placement, list);
    });

    renderOffers(rows, now, file);
  }

  function cleanup() {
    ALL_PLACEMENTS.forEach(function (placement) {
      if (placement === "sidebar") return; // الشريط بيتحجز بس لما الإعلان يوصل
      var slots = slotsOf(placement);
      for (var i = 0; i < slots.length; i += 1) {
        if (slots[i].getAttribute("data-state") === "loading") {
          removeSlot(placement);
          return;
        }
      }
    });
  }

  function load() {
    if (isExcludedPage()) return;
    import("./site-runtime-settings.js?v=1").then(async runtime => {
      const settings = await runtime.settingsReady;
      if (runtime.underMaintenance(settings) || settings?.ads_enabled === false) {
        ALL_PLACEMENTS.forEach(function (placement) {
          if (placement === "sidebar") removeSidebar();
          else if (slotsOf(placement).length) removeSlot(placement);
        });
        return;
      }
      loadActiveAds();
    }).catch(loadActiveAds);
  }

  function loadActiveAds() {
    if (!window.fetch) return;

    addStyles();
    watchTheme();

    if (document.readyState !== "complete") {
      window.addEventListener("load", refreshTones, { once: true });
    }

    // حجز مساحة الأماكن المطلوبة قبل وصول الإعلانات، لمنع القفزة في الصفحة
    var kind = pageKind();
    var reserve;
    if (kind === "home") {
      reserve = HOME_PLACEMENTS.slice();
    } else {
      reserve = ["all-pages"];
      if (kind === "lesson") reserve = reserve.concat(["lesson-top", "lesson-bottom"]);
      else if (kind === "exams") reserve.push("exams-top");
    }
    reserve.forEach(function (placement) {
      if (slotClosed(placement)) return;
      getSlot(placement);
    });

    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
      cleanup();
    }, CFG.timeout);

    var url = CFG.rest +
      "?select=*" +
      "&active=eq.true" +
      "&status=eq.published" +
      "&order=created_at.asc.nullslast";

    var ADS_CACHE_KEY = "mzk:ads:1";
    var ADS_CACHE_TTL = 5 * 60 * 1000;
    try {
      var adsRaw = sessionStorage.getItem(ADS_CACHE_KEY);
      if (adsRaw) {
        var adsBox = JSON.parse(adsRaw);
        if (adsBox && Array.isArray(adsBox.d) && (Date.now() - (adsBox.t || 0)) < ADS_CACHE_TTL) {
          clearTimeout(timer);
          start(adsBox.d);
          return;
        }
      }
    } catch (e) {}

    fetch(url, {
      method: "GET",
      headers: {
        apikey: CFG.key,
        Authorization: "Bearer " + CFG.key,
        Accept: "application/json"
      },
      credentials: "omit",
      cache: "no-store",
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (rows) {
      clearTimeout(timer);
      if (!Array.isArray(rows)) throw new Error("unexpected payload");
      try { sessionStorage.setItem(ADS_CACHE_KEY, JSON.stringify({ t: Date.now(), d: rows })); } catch (e) {}
      start(rows);
    }).catch(function (error) {
      clearTimeout(timer);
      warn("تعذر تحميل الإعلانات:", error && error.message);
      cleanup();
    });
  }

  window.SiteAds = {
    version: "1.1.0",
    isLightPage: pageIsLight,
    refresh: function () {
      started = false;
      load();
    },
    close: closeSlot
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", load, { once: true });
  } else {
    load();
  }
})();

/* ============================================================
   عدّاد المشاهدات والإحصائيات (مدموج جوه ads.js)
   ملف واحد بدل ملفين — بيشتغل على أي صفحة بتحمّل ads.js
   ============================================================ */

/*!
 * site-analytics.js — عدّاد مشاهدات الصفحات + قياس ظهور ونقر الإعلانات
 *
 * بيشتغل على كل صفحات الموقع:
 *  - يسجّل مشاهدة صفحة واحدة كل مرة تتفتح فيها الصفحة.
 *  - يسجّل ظهور الإعلان لما يبان فعلاً في الشاشة، والضغط لما الطالب يدوس عليه.
 *  - كل الأحداث بتتبعت في طلب واحد مجمّع، فمفيش طلبات كتير على الموبايل.
 *  - أي خطأ أو تعطيل في الشبكة = مفيش أي أثر على الصفحة (بيتجاهل بهدوء).
 *  - مفيش أي بيانات شخصية: مجرد معرّف عشوائي محفوظ في المتصفح، واسم الصفحة.
 *
 * كمان بيحمّل محرك الإعلانات (ads.js) في الصفحات اللي مفيهاش theme.js.
 */
(function () {
  "use strict";

  /* ==========================================================
     حماية العدّاد: مفيش أي إرسال إلا من دومين الموقع نفسه.
     - أي صفحة بتتفتح من ملف محلي (localhost / file://) أو من أي دومين
       تاني مش بتسجل ولا بتبعت حاجة، عشان صفحات المعاينة متتحسبش زوار.
     - ?nolog=1 (أو العلم المحفوظ في المتصفح) = السكربت بيقف خالص.
     لو الموقع اتنقل لدومين جديد، ضيفه في السطر اللي تحت.
     ========================================================== */
  var MZK_SITE_HOSTS = ["mezoabdeldayem7-sys.github.io"];
  try {
    var __mzkHost = String(location.hostname || "").toLowerCase();
    var __mzkNolog = /[?&]nolog=1(?:&|$)/.test(location.search || "");
    if (!__mzkNolog) { try { __mzkNolog = localStorage.getItem("mezo_nolog") === "1"; } catch (e2) {} }
    if (MZK_SITE_HOSTS.indexOf(__mzkHost) === -1 || __mzkNolog) {
      try { window.__mzkAnalyticsOff = 1; } catch (e3) {}
      return;
    }
  } catch (e) {}

  if (window.SiteAnalytics) return;
  window.SiteAnalytics = true;

  var CFG = {
    rpc: "https://zfxxvxoysxfmpyywtwpv.supabase.co/rest/v1/rpc/track_events",
    key: "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp",
    flushDelay: 1200,
    maxBatch: 25,
    debug: window.SITE_ANALYTICS_DEBUG === true
  };

  var VISITOR_KEY = "site_visitor_id";
  var queue = [];
  var timer = null;
  var seenImpressions = {};
  var sentPageview = false;

  /* ---------------- أدوات صغيرة ---------------- */

  function pageKey() {
    var parts = (location.pathname || "/").split("/");
    var file = (parts[parts.length - 1] || "index.html").toLowerCase();
    return file || "index.html";
  }

  function isAdminPage() {
    var file = pageKey();
    return file === "admin.html" || file === "admin.htm";
  }

  function makeId() {
    try {
      if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    } catch (e) {}
    var out = "";
    try {
      var bytes = new Uint8Array(16);
      (window.crypto || window.msCrypto).getRandomValues(bytes);
      for (var i = 0; i < bytes.length; i += 1) out += ("0" + bytes[i].toString(16)).slice(-2);
    } catch (e) {
      out = "";
    }
    if (!out) out = String(Date.now()) + Math.random().toString(16).slice(2, 10);
    return out;
  }

  // معرّف الزائر: عشوائي، محفوظ في المتصفح، بيتغيّر لو المستخدم مسح بيانات الموقع.
  // بيتحسب "زائر واحد في اليوم" في قاعدة البيانات (عدّ المتصفحات المختلفة).
  function visitorId() {
    try {
      var value = localStorage.getItem(VISITOR_KEY);
      if (value && /^[A-Za-z0-9_-]{8,64}$/.test(value)) return value;
      value = makeId();
      localStorage.setItem(VISITOR_KEY, value);
      return value;
    } catch (e) {
      return "";
    }
  }

  function warn() {
    if (!CFG.debug) return;
    try {
      console.warn.apply(console, ["[analytics]"].concat([].slice.call(arguments)));
    } catch (e) {}
  }

  /* ---------------- استثناء المالك ومتصفح الفحص ---------------- */

  /* مالك الموقع بيسجل دخوله في admin.html، وساعتها بيتحط المفتاح mezo_owner على نفس الـorigin.
     وجوده معناه: متصفح المالك أو متصفح الفحص، فمفيش أي مشاهدة أو حدث بيتسجل منه. */
  function isOwnerBrowser() {
    try {
      /* ?nolog=1 في اللينك أو العلم المحفوظ: متصفح فحص/مالك */
      if (/[?&]nolog=[01](?:&|$)/.test(location.search || "")) return true;
      if (localStorage.getItem("mezo_nolog") === "1") return true;
      return localStorage.getItem("mezo_owner") === "1";
    } catch (e) {
      return false; /* المتصفح مانع التخزين: نكمل عادي */
    }
  }

  /* ---------------- منع تكرار المشاهدة لنفس الصفحة ---------------- */

  /* مشاهدة واحدة لكل visitor_id وصفحة في يوم القاهرة الحالي. */
  var PAGE_VIEW_STORE_KEY = "pvwin_events_cairo_day:";

  function pvCairoDay() {
    try {
      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit"
      }).format(new Date());
    } catch (e) { return ""; }
  }

  function pageviewSeenToday() {
    try {
      var key = PAGE_VIEW_STORE_KEY + visitorId() + ":" + pageKey();
      return localStorage.getItem(key) === pvCairoDay();
    } catch (e) {
      return false; /* المتصفح مانع التخزين: نرسل عادي */
    }
  }

  function markPageviewSeenToday() {
    try {
      var key = PAGE_VIEW_STORE_KEY + visitorId() + ":" + pageKey();
      localStorage.setItem(key, pvCairoDay());
    } catch (e) {}
  }

  /* ---------------- الطابور والإرسال ---------------- */

  function push(type, adId) {
    if (isOwnerBrowser()) return; /* متصفح المالك أو الفحص: مفيش أي حدث */
    if (isAdminPage()) return;
    if (!window.fetch) return;

    /* مشاهدة واحدة لكل صفحة وزائر في يوم القاهرة الحالي */
    if (type === "pageview") {
      if (pageviewSeenToday()) return;
      markPageviewSeenToday();
    }

    queue.push({
      t: type,
      p: pageKey(),
      v: visitorId(),
      a: adId ? String(adId) : null
    });

    if (queue.length >= CFG.maxBatch) {
      flush();
      return;
    }

    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      flush();
    }, CFG.flushDelay);
  }

  function send(batch) {
    if (isOwnerBrowser()) return;
    try {
      fetch(CFG.rpc, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": CFG.key,
          "Authorization": "Bearer " + CFG.key
        },
        body: JSON.stringify({ p_events: batch }),
        credentials: "omit",
        cache: "no-store",
        keepalive: true
      }).then(function (response) {
        if (!response.ok) warn("HTTP " + response.status);
      }).catch(function (error) {
        warn("تعذر إرسال الأحداث:", error && error.message);
      });
    } catch (e) {
      warn("تعذر إرسال الأحداث:", e && e.message);
    }
  }

  function flush() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (!queue.length) return;

    var batch = queue.splice(0, CFG.maxBatch);
    send(batch);

    if (queue.length) {
      timer = setTimeout(function () {
        timer = null;
        flush();
      }, 400);
    }
  }

  /* ---------------- الواجهة ---------------- */

  function pageview() {
    if (sentPageview) return;
    sentPageview = true;
    push("pageview", null);
  }

  function impression(adId) {
    if (!adId) return;
    var key = String(adId);
    if (seenImpressions[key]) return;
    seenImpressions[key] = true;
    push("ad_impression", key);
  }

  function adClick(adId) {
    if (!adId) return;
    push("ad_click", String(adId));
  }

  window.SiteAnalytics = {
    version: "1.0.0",
    pageKey: pageKey,
    pageview: pageview,
    impression: impression,
    click: adClick,
    flush: flush
  };

  /* ---------------- تحميل محرك الإعلانات ---------------- */

  function loadAdsEngine() {
    if (window.SiteAdsEngine) return;
    if (document.querySelector("script[data-site-ads]")) return;

    var script = document.createElement("script");
    script.src = "ads.js";
    script.async = true;
    script.setAttribute("data-site-ads", "1");
    script.onerror = function () {};
    (document.head || document.documentElement).appendChild(script);
  }

  /* ---------------- التشغيل ---------------- */

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flush();
  });
  window.addEventListener("pagehide", flush);

  function start() {
    pageview();
    loadAdsEngine();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
