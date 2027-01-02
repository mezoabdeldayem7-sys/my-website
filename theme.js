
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

    /* ستايل الطباعة مش محتاجينه غير وقت الطباعة — بنحمّله عند beforeprint
       بدل ما يتنزّل مع كل زيارة (وفيه صفحات بتحمّله في الـ head كمان) */
    (function () {
        var load = function () { try { loadPrintStyles(); } catch (e) {} };
        window.addEventListener("beforeprint", load, { once: true });
        try {
            var mq = window.matchMedia && window.matchMedia("print");
            if (mq && mq.addEventListener) mq.addEventListener("change", function (e) { if (e.matches) load(); });
        } catch (e) {}
    })();

    // تأجيل الملفات غير الحرجة لما بعد أول رسم الصفحة
    function deferAfterLoad(fn) {
        var run = function () { try { fn(); } catch (e) {} };
        if (document.readyState === "complete") { setTimeout(run, 800); return; }
        window.addEventListener("load", function () { setTimeout(run, 800); }, { once: true });
    }

    // ==========================================
    // التحديث التلقائي: بيجيب آخر نسخة من غير ما الطالب يعمل حاجة
    // ==========================================
    (function () {
        if (document.getElementById("mzk-live-update")) return;
        var s = document.createElement("script");
        s.id = "mzk-live-update";
        s.src = "live-update.js?v=1";
        s.defer = true;
        (document.head || document.documentElement).appendChild(s);
    })();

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

    deferAfterLoad(loadAuth);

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

    deferAfterLoad(loadSocialBar);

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
            // الإعلانات مش حرجة: بتتحمّل أول ما الصفحة تهدى أو عند أول تفاعل من الطالب
            (function () {
                var done = false;
                var fire = function () { if (done) return; done = true; loadAdsEngine(); };
                ["pointerdown", "keydown", "scroll", "touchstart"].forEach(function (ev) {
                    window.addEventListener(ev, fire, { once: true, passive: true });
                });
                var later = function () {
                    if (typeof requestIdleCallback === "function") requestIdleCallback(fire, { timeout: 6000 });
                    else setTimeout(fire, 3000);
                };
                if (document.readyState === "complete") setTimeout(later, 400);
                else window.addEventListener("load", function () { setTimeout(later, 400); }, { once: true });
            })();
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

/* محمّل أيقونة البحث في الهيدر — الكود نفسه في site-search.js */
(function () {
  "use strict";
  try {
    if (window.__mzkSearchIcon || window.__mzkSearchLoader) return;
    window.__mzkSearchLoader = 1;
    var f = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (f === "search.html" || f === "admin.html" || f === "auth.html" || f === "maintenance.html") return;
    var inject = function () {
      var s = document.createElement("script");
      s.src = "site-search.js?v=1";
      s.defer = true;
      (document.head || document.documentElement).appendChild(s);
    };
    /* زرار البحث مش حرج: بيتحمّل بعد load مع باقي الملفات غير الحرجة */
    if (document.readyState === "complete") { setTimeout(inject, 800); return; }
    window.addEventListener("load", function () { setTimeout(inject, 800); }, { once: true });
  } catch (e) {}
})();

/* محمّل إصلاح ترتيب المعادلات (bidi) — الكود نفسه في bidi-fix.js
   عشان الصفحات اللي مش بتحمّل theme.js تقدر تحمّله لوحدها. */
(function () {
  "use strict";
  if (window.__mzkBidi || window.__mzkBidiLoader) return;
  window.__mzkBidiLoader = 1;
  var s = document.createElement("script");
  s.src = "bidi-fix.js";
  s.async = true;
  (document.head || document.documentElement).appendChild(s);
})();
