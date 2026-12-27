
// ==========================================
// نظام المظهر الموحد لجميع صفحات الموقع
// Nova Tec
// ==========================================

(function () {
    "use strict";

    // ==========================================
    // ستايل الطباعة الموحد (print-watermark.css)
    // الصفحات القديمة اللي مش حاطة اللينك في الـ head بتاخده من هنا
    // ==========================================
    function loadPrintStyles() {
        if (document.querySelector('link[href*="print-watermark.css"]')) return;

        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "print-watermark.css";
        (document.head || document.documentElement).appendChild(link);
    }

    loadPrintStyles();

    // ==========================================
    // نظام الحساب (auth.js): زرار الدخول في الهيدر
    // ملف واحد بيتحمّل مع المظهر على كل صفحات الموقع
    // ==========================================
    function loadAuth() {
        if (window.__MZK_AUTH_LOADED) return;
        if (document.querySelector('script[src*="auth.js"]')) return;

        const script = document.createElement("script");
        script.src = "auth.js?v=3";
        script.async = false;
        (document.head || document.documentElement).appendChild(script);
    }

    loadAuth();

    // ==========================================
    // شريط التواصل آخر كل صفحة (social-bar.js)
    // ملف واحد بيبني الشريط، ومش بيتحمّل جوه admin
    // ==========================================
    function loadSocialBar() {
        if (window.__MZK_SOCIAL_BAR) return;
        if (document.querySelector('script[src*="social-bar.js"]')) return;

        const script = document.createElement("script");
        script.src = "social-bar.js?v=1";
        script.async = false;
        (document.head || document.documentElement).appendChild(script);
    }

    loadSocialBar();

    // استرجاع المظهر المحفوظ
    function storedTheme() {
        try {
            const value = localStorage.getItem("theme");
            return value === "light" || value === "dark" ? value : null;
        } catch (e) { return null; }
    }

    // تطبيق المظهر
    function applyTheme(theme, persist = true) {
        const isLight = theme === "light";

        document.body.classList.toggle("light-mode", isLight);

        if (persist) try { localStorage.setItem("theme", isLight ? "light" : "dark"); } catch (e) {}

        updateThemeButton();
    }

    // تغيير المظهر
    window.toggleTheme = function () {
        const isLight = document.body.classList.contains("light-mode");

        applyTheme(isLight ? "dark" : "light");
    };

    // تحديث شكل الزر
    function updateThemeButton() {
        const button = document.querySelector(".theme-button");

        if (!button) return;

        const isLight = document.body.classList.contains("light-mode");
        const t = function (ar) {
            return window.SiteI18n ? window.SiteI18n.t(ar) : ar;
        };

        button.textContent = isLight ? "🌙" : "☀️";
        button.setAttribute(
            "aria-label",
            t(isLight ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح")
        );

        button.title = t(isLight ? "الوضع الداكن" : "الوضع الفاتح");
    }

    // إنشاء تصميم الزر الموحد
    function addThemeButtonStyle() {
        if (document.getElementById("unified-theme-style")) return;

        const style = document.createElement("style");

        style.id = "unified-theme-style";

        style.textContent = `
            .theme-button {
                position: fixed !important;
                bottom: 22px !important;
                left: 22px !important;
                right: auto !important;
                top: auto !important;

                width: 52px !important;
                height: 52px !important;

                display: flex !important;
                align-items: center !important;
                justify-content: center !important;

                border: 1px solid #d4af37 !important;
                border-radius: 50% !important;

                background: #171717 !important;
                color: #ffffff !important;

                font-size: 24px !important;
                cursor: pointer !important;

                box-shadow: 0 5px 20px rgba(0,0,0,0.35) !important;

                z-index: 99999 !important;

                transition: 0.25s ease !important;
            }

            .theme-button:hover {
                transform: translateY(-4px) scale(1.05) !important;
                background: #d4af37 !important;
                color: #111 !important;
            }

            body.light-mode .theme-button {
                background: #ffffff !important;
                color: #111111 !important;
                border-color: #b58b18 !important;
            }

            @media (max-width: 600px) {
                .theme-button {
                    width: 46px !important;
                    height: 46px !important;
                    bottom: 16px !important;
                    left: 16px !important;
                    font-size: 21px !important;
                }
            }
        `;

        document.head.appendChild(style);
    }


    // ==========================================
    // إعدادات القراءة: الخط وحجم الخط
    // بتتحفظ على جهاز الطالب في نفس المكان اللي المظهر بيتحفظ فيه
    // ==========================================
    var SITE_FONTS = [
        { id: "default", label: "افتراضي", en: "Default", stack: "Arial, Tahoma, sans-serif", google: "" },
        { id: "naskh", label: "نسخ", en: "Naskh", stack: "'Noto Naskh Arabic', Arial, Tahoma, sans-serif", google: "Noto+Naskh+Arabic:wght@400;600;700" },
        { id: "amiri", label: "أميري", en: "Amiri", stack: "Amiri, 'Noto Naskh Arabic', Arial, Tahoma, serif", google: "Amiri:wght@400;700" },
        { id: "cairo", label: "كايرو", en: "Cairo", stack: "Cairo, Arial, Tahoma, sans-serif", google: "Cairo:wght@400;600;700" }
    ];

    var SIZE_MIN = 85;
    var SIZE_MAX = 165;

    function readSetting(key, fallback) {
        try {
            var value = localStorage.getItem(key);
            return value === null ? fallback : value;
        } catch (e) {
            return fallback;
        }
    }

    function saveSetting(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (e) {}
    }

    function siteFontById(id) {
        for (var i = 0; i < SITE_FONTS.length; i++) {
            if (SITE_FONTS[i].id === id) return SITE_FONTS[i];
        }
        return SITE_FONTS[0];
    }

    function readSiteSize() {
        var n = parseInt(readSetting("bio.size", "100"), 10);
        if (isNaN(n) || n < SIZE_MIN || n > SIZE_MAX) n = 100;
        return n;
    }

    function loadSiteFontFace(font) {
        if (!font || !font.google) return;
        if (document.querySelector('link[data-site-font="' + font.google + '"]')) return;

        var link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "https://fonts.googleapis.com/css2?family=" + font.google + "&display=swap";
        link.setAttribute("data-site-font", font.google);
        document.head.appendChild(link);
    }

    function addReadingStyle() {
        if (document.getElementById("site-reading-style")) return;

        var style = document.createElement("style");
        style.id = "site-reading-style";
        var z = "calc(var(--site-zoom) * ";
        var rules = [
            ":root{--site-zoom:1}",
            "main.wrap{font-family:inherit}",
            "main:not(.wrap){zoom:var(--site-zoom)}"
        ];

        // حجم الخط بيتحسب على حجم النص الأصلي في كل عنصر، فالكلام بيلف تاني بدل ما يطلع بره الشاشة
        var scaled = [
            ["main.wrap p", "15.5px"],
            ["main.wrap li", "15.5px"],
            ["main.wrap .note", "15px"],
            ["main.wrap .body-sec h2", "19px"],
            ["main.wrap h3.sub-h", "15.5px"],
            ["main.wrap .book-table th", "14.5px"],
            ["main.wrap .book-table td", "14.5px"],
            ["main.wrap figcaption", "13.5px"],
            ["main.wrap .fig-credit", "11px"],
            ["main.wrap .credits p", "12.5px"],
            ["main.wrap .credits li", "12.5px"],
            ["main.wrap .intro", "15.5px"],
            ["main.wrap .meta-line", "14px"],
            ["main.wrap .sum-list li", "15.5px"]
        ];

        for (var r = 0; r < scaled.length; r++) {
            rules.push(scaled[r][0] + "{font-size:" + z + scaled[r][1] + ")}");
        }

        style.textContent = rules.join("");
        document.head.appendChild(style);
    }

    function applySiteFont(id) {
        var font = siteFontById(id);
        loadSiteFontFace(font);

        var main = document.querySelector("main");
        if (main) main.style.fontFamily = font.stack;

        var chips = document.querySelectorAll(".site-font");
        for (var i = 0; i < chips.length; i++) {
            chips[i].setAttribute(
                "aria-pressed",
                chips[i].getAttribute("data-font") === font.id ? "true" : "false"
            );
        }

        return font.id;
    }

    function applySiteSize(percent) {
        document.documentElement.style.setProperty("--site-zoom", String(percent / 100));

        var labels = document.querySelectorAll(".site-size-val");
        for (var i = 0; i < labels.length; i++) labels[i].textContent = percent + "%";

        return percent;
    }

    window.SITE_FONTS = SITE_FONTS;
    window.SITE_SIZE_MIN = SIZE_MIN;
    window.SITE_SIZE_MAX = SIZE_MAX;

    window.getSiteFont = function () {
        return siteFontById(readSetting("bio.font", "default")).id;
    };

    window.getSiteSize = function () {
        return readSiteSize();
    };

    window.setSiteFont = function (id) {
        var applied = applySiteFont(id);
        saveSetting("bio.font", applied);
        return applied;
    };

    window.setSiteSize = function (percent) {
        var n = parseInt(percent, 10);
        if (isNaN(n)) n = 100;
        if (n < SIZE_MIN) n = SIZE_MIN;
        if (n > SIZE_MAX) n = SIZE_MAX;
        applySiteSize(n);
        saveSetting("bio.size", String(n));
        return n;
    };

    function initReadingSettings() {
        addReadingStyle();
        applySiteFont(readSetting("bio.font", "default"));
        applySiteSize(readSiteSize());
    }

    // تجهيز الزر
    function setupThemeButton() {
        addThemeButtonStyle();

        let button = document.querySelector(".theme-button");

        if (!button) {
            button = document.createElement("button");
            button.className = "theme-button";
            button.type = "button";

            document.body.appendChild(button);
        }

        // توحيد وظيفة الزر في جميع الصفحات
        button.onclick = window.toggleTheme;

        updateThemeButton();
    }

    // بدء النظام
    let runtimeDefaultTheme = "dark";
    function initializeTheme() {
        applyTheme(storedTheme() || runtimeDefaultTheme, false);
        setupThemeButton();
        initReadingSettings();

        // أي تغيير في الإعدادات من تاب تاني يتطبق هنا
        window.addEventListener("storage", function (e) {
            if (e.key === "bio.font") applySiteFont(readSetting("bio.font", "default"));
            if (e.key === "bio.size") applySiteSize(readSiteSize());
        });

        // تغيير اللغة بيغير كلام زر المظهر
        window.addEventListener("site:lang", updateThemeButton);
    }


    // ==========================================
    // تحميل محرك الإعلانات الموحد (ads.js)
    // ملف مستقل: أي خطأ أو غياب للملف لا يؤثر على الصفحة
    // ==========================================
    function loadAdsEngine() {
        if (window.SiteAdsEngine) return;

        if (document.querySelector('script[data-site-ads]')) return;

        const script = document.createElement("script");

        script.src = "ads.js";
        script.async = true;
        script.setAttribute("data-site-ads", "1");

        script.onerror = function () {
            // لا شيء: الموقع يعمل عادي بدون إعلانات
        };

        (document.head || document.documentElement).appendChild(script);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeTheme);
    } else {
        initializeTheme();
    }

    function applyPublicCopy(settings) {
        const fields = [
            ["site_name", "[data-platform-name]"],
            ["tagline", "[data-platform-tagline]"],
            ["welcome_message", "[data-platform-welcome]"]
        ];
        for (const [key, selector] of fields) {
            const value = typeof settings[key] === "string" ? settings[key].trim() : "";
            if (!value || (key === "site_name" && value === "مذكرة")) continue;
            document.querySelectorAll(selector).forEach(node => {
                node.setAttribute("data-no-i18n", "");
                if (node.textContent !== value) node.textContent = value;
            });
        }
    }

    import("./site-runtime-settings.js?v=1").then(async runtime => {
        const settings = await runtime.settingsReady;
        if (runtime.underMaintenance(settings)) return;
        const apply = () => {
            if (settings) {
                if (["dark", "light"].includes(settings.default_theme)) {
                    runtimeDefaultTheme = settings.default_theme;
                    if (!storedTheme()) applyTheme(runtimeDefaultTheme, false);
                }
                applyPublicCopy(settings);
                window.addEventListener("site:lang", () => applyPublicCopy(settings));
            }
            // Ads.js also checks the setting if another existing script loads it.
            loadAdsEngine();
        };
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply, {once: true});
        else apply();
    }).catch(loadAdsEngine);

})();

/* ظهور المحتوى: بيقرا من اللوحة الصفحات اللي اتخفت ويقفلها/يشيل لينكها */
(function () {
  try {
    var f = (location.pathname.split("/").pop() || "").toLowerCase();
    if (f === "admin.html" || f === "maintenance.html" || f === "auth.html") return;
    if (window.__mzkContentVis) return;
    window.__mzkContentVis = 1;
    var s = document.createElement("script");
    s.src = "content-visibility.js?v=1";
    s.defer = true;
    (document.head || document.documentElement).appendChild(s);
  } catch (e) {}
})();

/* ==========================================================
   إصلاح ترتيب المعادلات والأرقام اللاتينية جوّه الكلام العربي (bidi)
   المشكلة: في سطر عربي، الرموز = + − × ÷ : / والأقواس والأرقام اللاتينية
   بتتعامل كأنها محايدة، فالسطر بيتعاد ترتيبه ويطلع متقطّع أو مقلوب.
   الحل: أي مقطع رياضي/لاتيني جوّه نص عربي بيتلف في <bdi dir="ltr">،
   فيتعامل كوحدة واحدة باتجاه واحد من غير ما يأثر على ترتيب الجملة.
   ملاحظة: مفيش أي تغيير في النص نفسه — اللف بيحصل في الـDOM بس.
   ========================================================== */
(function () {
  "use strict";

  if (window.__mzkBidi) return;
  window.__mzkBidi = 1;

  var SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1,
    CODE: 1, PRE: 1, KBD: 1, SAMP: 1, SVG: 1, MATH: 1, BDI: 1, BDO: 1,
    NOSCRIPT: 1, IFRAME: 1, CANVAS: 1, VIDEO: 1, AUDIO: 1
  };

  /* حروف/رموز ممكن تبدأ بيها الحزمة: لاتيني، أرقام، يوناني، وحدات، رموز رياضية */
  var START = "A-Za-z0-9\\u0660-\\u0669\\u0370-\\u03ff\\u00b0\\u00b1\\u00b2\\u00b3\\u00b5\\u00bc-\\u00be\\u2150-\\u215e" +
    "\\u2070-\\u209f\\u2113\\u2126\\u2200-\\u22ff\\u221a\\u2212\\u00d7\\u00f7(\\[";
  /* اللي ممكن يكمّل جوّه الحزمة: نفس الحروف + عمليات ومسافات وأقواس */
  var BODY = START + "\\u066b\\u066c.,;:!?\\/\\\\=_+\\-\\u2013\\u2014\\u00b7\\u2032\\u2033\\u2190-\\u21ff*^<>~%&@#$|{}\\)\\]\\t ";

  var RUN = new RegExp("[" + START + "][" + BODY + "]*", "g");
  /* لازم يكون فيها حرف لاتيني/يوناني/وحدة أو علامة عملية — مش أرقام لوحدها */
  var SIGNAL = /[A-Za-z\u0370-\u03ff\u00b0\u00b1\u00b2\u00b3\u00b5\u00bc-\u00be\u2150-\u215e\u2070-\u209f\u2113\u2126\u2200-\u22ff]|[=+\-\u2212\u00d7\u00f7\/\u00b7:^_<>\u2248\u2260\u2264\u2265\u2013\u2014\u2190-\u21ff\u2032\u2033]/;

  var dirCache = null;

  function isRTL(el) {
    if (!dirCache) dirCache = new Map();
    if (dirCache.has(el)) return dirCache.get(el);
    var d = "";
    try { d = getComputedStyle(el).direction || ""; } catch (e) {}
    var rtl = d !== "ltr";
    dirCache.set(el, rtl);
    return rtl;
  }

  function skipParent(el) {
    var e = el, guard = 0;
    while (e && e !== document.body && guard < 12) {
      if (e.nodeType === 1) {
        if (SKIP_TAGS[e.tagName]) return true;
        if (e.getAttribute && (e.getAttribute("data-no-bidi") !== null)) return true;
      }
      e = e.parentElement;
      guard += 1;
    }
    return false;
  }

  function fixNode(node) {
    var text = node.nodeValue;
    if (!text || text.length < 2) return false;
    if (!SIGNAL.test(text)) return false;

    var parent = node.parentNode;
    if (!parent || parent.nodeType !== 1) return false;
    if (skipParent(parent)) return false;
    if (!isRTL(parent)) return false;

    RUN.lastIndex = 0;
    var m, last = 0, parts = null;
    while ((m = RUN.exec(text)) !== null) {
      var raw = m[0];
      var lead = raw.length - raw.replace(/^\s+/, "").length;
      var core = raw.trim();
      if (!core || !SIGNAL.test(core)) continue;
      var start = m.index + lead;
      if (!parts) parts = [];
      if (start > last) parts.push(text.slice(last, start));
      parts.push({ math: core });
      last = start + core.length;
    }
    if (!parts) return false;
    if (last < text.length) parts.push(text.slice(last));

    var frag = document.createDocumentFragment();
    for (var i = 0; i < parts.length; i += 1) {
      var p = parts[i];
      if (typeof p === "string") {
        frag.appendChild(document.createTextNode(p));
      } else {
        var b = document.createElement("bdi");
        b.setAttribute("dir", "ltr");
        b.textContent = p.math;
        frag.appendChild(b);
      }
    }
    parent.replaceChild(frag, node);
    return true;
  }

  function run() {
    if (!document.body) return;
    dirCache = null;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var batch = [], n;
    while ((n = walker.nextNode())) batch.push(n);
    var changed = 0;
    for (var i = 0; i < batch.length; i += 1) {
      try { if (fixNode(batch[i])) changed += 1; } catch (e) {}
    }
    return changed;
  }

  window.__mzkBidiRun = run;

  if (document.readyState !== "loading") setTimeout(run, 60);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(run, 60); });
  window.addEventListener("load", function () { setTimeout(run, 400); });
  document.addEventListener("bankItemsReady", function () { setTimeout(run, 300); });
  setTimeout(run, 1500);
  setTimeout(run, 3500);
})();
