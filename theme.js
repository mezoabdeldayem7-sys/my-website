
// ==========================================
// نظام المظهر الموحد لجميع صفحات الموقع
// Nova Tec
// ==========================================

(function () {
    "use strict";

    // استرجاع المظهر المحفوظ
    const savedTheme = localStorage.getItem("theme") || "dark";

    // تطبيق المظهر
    function applyTheme(theme) {
        const isLight = theme === "light";

        document.body.classList.toggle("light-mode", isLight);

        localStorage.setItem("theme", isLight ? "light" : "dark");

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

        button.textContent = isLight ? "🌙" : "☀️";
        button.setAttribute(
            "aria-label",
            isLight ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح"
        );

        button.title = isLight ? "الوضع الداكن" : "الوضع الفاتح";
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
    function initializeTheme() {
        applyTheme(savedTheme);
        setupThemeButton();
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

    loadAdsEngine();

})();
