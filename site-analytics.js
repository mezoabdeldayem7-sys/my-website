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

  // علّم الوسم نفسه عشان ads.js ميحقنش نسخة تانية من الملف على نفس الصفحة
  try {
    var self = document.currentScript;
    if (self && !self.hasAttribute("data-site-analytics")) {
      self.setAttribute("data-site-analytics", "1");
    }
  } catch (e) {}

  /* ---------------- Google Analytics 4 (gtag) ---------------- */

  /* بيبعت مشاهدة الصفحة لجوجل بنفس شروط عدّاد الموقع:
     مفيش إرسال من متصفح المالك/الأدمن، ولا من متصفح ?nolog=1، ولا من admin.html.
     مكانه قبل الخروج المبكر بتاع النسخة التانية، عشان يشتغل مرة واحدة بس في كل صفحة. */
  var GA4_ID = "G-G4YK9HLQJZ";

  function startGA4() {
    if (!GA4_ID) return;
    try {
      if (isNologBrowser() || isOwnerBrowser() || isAdminPage()) return;
      if (window.__mzkGA4) return;
      window.__mzkGA4 = 1;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", GA4_ID, { anonymize_ip: true });
      var g = document.createElement("script");
      g.async = true;
      g.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4_ID;
      (document.head || document.documentElement).appendChild(g);
    } catch (e) { /* أي خطأ = مفيش أي أثر على الصفحة */ }
  }

  startGA4();

  // تأجيل الملفات غير الحرجة (إعلانات/انترستيشن) لما بعد load
  function deferAfterLoad(fn) {
    var run = function () { try { fn(); } catch (e) {} };
    if (document.readyState === "complete") { setTimeout(run, 900); return; }
    window.addEventListener("load", function () { setTimeout(run, 900); }, { once: true });
  }

  /* إعلان شاشة البداية (ملف مستقل): لازم يتحمّل حتى لو نسخة تانية من العدّاد
   * (المدمجة جوه ads.js) سبقت وعلّمت window.SiteAnalytics. */
  function loadInterstitial() {
    if (window.SiteInterstitial) return;
    if (document.querySelector("script[data-site-interstitial]")) return;

    var tag = document.createElement("script");
    tag.src = "interstitial.js";
    tag.async = true;
    tag.setAttribute("data-site-interstitial", "1");
    tag.onerror = function () {};
    (document.head || document.documentElement).appendChild(tag);
  }

  deferAfterLoad(loadInterstitial);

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
  /* متصفح متعلّم بـ?nolog=1: مفيش أي حدث (نفس منطق visitor-tracker.js) */
  function isNologBrowser() {
    try {
      if (/[?&]nolog=[01](?:&|$)/.test(location.search || "")) return true;
      return localStorage.getItem("mezo_nolog") === "1";
    } catch (e) {
      return false;
    }
  }

  function isOwnerBrowser() {
    if (isNologBrowser()) return true;
    try {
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
    /* حماية إضافية: أي حدث متأخر من متصفح متعلّم ميتنفذش */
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

  /* ---------------- حضور الزائر: مين على الموقع دلوقتي ---------------- */
  /* بيبعت نبضة كل دقيقة للدالة track_presence ومعاها معرّف المتصفح والصفحة.
     لو الطالب داخل بحسابه بنبعت الـJWT بتاعه كمان عشان السيرفر يعرف الحساب من auth.uid()
     مش من حقل ممكن حد يزوّره. أي فشل هنا بيتجاهل بهدوء ومابيأثرش على الصفحة. */
  var PRESENCE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co/rest/v1/rpc/track_presence";
  var PRESENCE_EVERY = 60000;
  var presenceTimer = null;

  function studentToken() {
    try {
      var raw = localStorage.getItem("mzk.auth.v1");
      if (!raw) return "";
      var s = JSON.parse(raw);
      return (s && s.access_token) ? String(s.access_token) : "";
    } catch (e) { return ""; }
  }

  function pingPresence() {
    try {
      if (isOwnerBrowser() || isAdminPage()) return;
      var v = visitorId();
      if (!v) return;
      var tok = studentToken();
      fetch(PRESENCE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": CFG.key,
          "Authorization": "Bearer " + (tok || CFG.key)
        },
        body: JSON.stringify({ p_visitor: v, p_page: pageKey() }),
        credentials: "omit",
        cache: "no-store",
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  function startPresence() {
    pingPresence();
    if (presenceTimer) return;
    presenceTimer = setInterval(function () {
      if (document.visibilityState === "hidden") return;
      pingPresence();
    }, PRESENCE_EVERY);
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
    else if (typeof startPresence === "function") pingPresence();
  });
  window.addEventListener("pagehide", flush);

  function start() {
    const active = function () { pageview(); deferAfterLoad(loadAdsEngine); startPresence(); };
    import("./site-runtime-settings.js?v=1").then(async runtime => {
      if (!runtime.underMaintenance(await runtime.settingsReady)) active();
    }).catch(active);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
