/* =========================================================
   social-bar.js — شريط «تواصل معانا» آخر كل صفحة
   ملف واحد بيتحمّل في كل الصفحات، فمفيش كود متكرر في كل صفحة.
   بيظهر آخر الصفحة تحت الفوتر (مش ثابت ومش عايم)، ومش بيظهر في admin.html.
   =========================================================
   تفعيل كارت إنستجرام:
   1) INSTAGRAM_URL فيها اللينك = الكارت شغال. لو سيبتها فاضية "" الكارت بيقفل ويظهر عليه «قريبًا».
   2) أول ما حساب إنستجرام يتعمل، حط اللينك كامل هنا:
        var INSTAGRAM_URL = "https://www.instagram.com/mozakera_eg/";
      وارفع الملف ده بس. الكارت هيتفعّل لوحده في كل الصفحات.
   3) لو عايز الكارت يختفي خالص لحد ما الحساب يتعمل:
        var INSTAGRAM_CARD = false;
   ========================================================= */

(function () {
    "use strict";

    // ====== إعدادات الشريط ======
    var INSTAGRAM_URL = "https://www.instagram.com/mozakera_eg/";   // ← لينك حساب إنستجرام
    var INSTAGRAM_CARD = true;    // ← false = الكارت ميظهرش خالص

    var WHATSAPP_URL = "https://wa.me/201098714097";
    var TIKTOK_URL = "https://www.tiktok.com/@mozakera_eg";
    // ============================

    if (window.__MZK_SOCIAL_BAR) return;
    window.__MZK_SOCIAL_BAR = true;

    // مش جوه admin، ومش جوه صفحة متحطّة في iframe (عشان ميتكررش)
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    if (page === "admin.html" || page === "admin") return;
    if (window.top !== window.self) return;

    // ====== الأيقونات ======
    var ICON_WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.347-.347.52-.52.174-.174.232-.298.347-.497.115-.198.057-.371-.018-.52-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.263.489 1.694.625.712.227 1.36.195 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';

    var ICON_TT = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>';

    var ICON_IG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="3.1" y="3.1" width="17.8" height="17.8" rx="5.2"/><circle cx="12" cy="12" r="4.15"/><circle cx="17.3" cy="6.7" r="1.05" fill="currentColor" stroke="none"/></svg>';

    var ICON_GO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

    // ====== نصوص عربي / إنجليزي ======
    var TXT = {
        eyebrow: ["تابعنا", "Follow us"],
        titleAr: 'تواصل <span>معانا</span>',
        titleEn: 'Talk to <span>us</span>',
        sub: ["عندك سؤال أو محتاج مساعدة؟ ابعتلنا في أي وقت، إحنا هنا.", "Have a question or need help? Message us any time."],
        waName: ["دعم واتساب", "WhatsApp support"],
        waDesc: ["ابعتلنا رسالة وهنساعدك.", "Send us a message and we'll help you."],
        ttName: ["تيك توك", "TikTok"],
        ttDesc: '<span class="mzk-sb-handle" dir="ltr">@mozakera_eg</span>',
        igName: ["إنستجرام", "Instagram"],
        igDesc: '<span class="mzk-sb-handle" dir="ltr">@mozakera_eg</span>',
        soon: ["قريبًا", "Soon"],
        barLabel: ["تواصل معانا على السوشيال ميديا", "Contact us on social media"]
    };

    function lang() {
        return document.documentElement.getAttribute("data-lang") === "en" ? 1 : 0;
    }

    function pair(ar, en, attr) {
        return ' data-i18n-' + (attr || "en") + '="' + en.replace(/"/g, "&quot;") + '" data-i18n-ar="' + ar.replace(/"/g, "&quot;") + '"';
    }

    function css() {
        return [
            ".mzk-sb{--mzk-g:#e9c46a;--mzk-g2:#c99b3c;--mzk-p:#111824;--mzk-p2:#151e2b;--mzk-t:#f4f6fa;--mzk-m:#aeb9c9;--mzk-b:rgba(233,196,106,.20);",
            "position:relative;z-index:1;margin:0;padding:30px 0 26px;border-top:1px solid var(--mzk-b);",
            "background:linear-gradient(180deg,rgba(233,196,106,.05),rgba(233,196,106,0) 72%);",
            "color:var(--mzk-t);font-family:inherit;line-height:1.7;text-align:center;-webkit-tap-highlight-color:transparent}",
            ".mzk-sb + footer{border-top:0}",

            ".mzk-sb *{box-sizing:border-box}",
            ".mzk-sb-in{width:min(900px,92%);margin:0 auto}",
            ".mzk-sb-head{margin:0 auto 18px;max-width:560px}",
            ".mzk-sb-eyebrow{display:inline-flex;align-items:center;gap:7px;padding:6px 14px;border-radius:999px;border:1px solid var(--mzk-b);background:rgba(233,196,106,.08);color:var(--mzk-g);font-size:12.5px;font-weight:700}",
            ".mzk-sb-title{margin:10px 0 6px;font-size:21px;font-weight:800;line-height:1.4}",
            ".mzk-sb-title span{color:var(--mzk-g)}",
            ".mzk-sb-sub{margin:0;color:var(--mzk-m);font-size:13.5px}",

            ".mzk-sb-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}",
            ".mzk-sb-card{display:flex;align-items:center;gap:12px;padding:14px 15px;border-radius:16px;border:1px solid var(--mzk-b);",
            "background:linear-gradient(145deg,var(--mzk-p2),var(--mzk-p));color:inherit;text-decoration:none;text-align:start;",
            "transition:transform .2s,border-color .2s,box-shadow .2s}",
            ".mzk-sb-card:hover{transform:translateY(-2px);border-color:rgba(233,196,106,.5);box-shadow:0 12px 28px rgba(0,0,0,.28)}",
            ".mzk-sb-ic{flex:0 0 44px;width:44px;height:44px;border-radius:13px;display:grid;place-items:center;border:1px solid transparent}",
            ".mzk-sb-ic svg{width:24px;height:24px;display:block}",
            ".mzk-sb-txt{flex:1;min-width:0;display:block}",
            ".mzk-sb-name{display:block;font-size:14.5px;font-weight:800;color:var(--mzk-t);line-height:1.5}",
            ".mzk-sb-desc{display:block;font-size:12px;color:var(--mzk-m);line-height:1.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
            ".mzk-sb-handle{display:inline-block;direction:ltr;unicode-bidi:isolate}",
            ".mzk-sb-go{flex:0 0 auto;width:20px;display:grid;place-items:center;color:var(--mzk-g)}",
            ".mzk-sb-go svg{width:16px;height:16px;display:block}",
            "html[dir=ltr] .mzk-sb-go svg{transform:scaleX(-1)}",

            ".mzk-sb-wa .mzk-sb-ic{background:rgba(37,211,102,.12);border-color:rgba(37,211,102,.32);color:#25d366}",
            ".mzk-sb-tt .mzk-sb-ic{background:rgba(244,246,250,.07);border-color:rgba(233,196,106,.22);color:#f4f6fa}",
            ".mzk-sb-ig .mzk-sb-ic{background:linear-gradient(135deg,#f9ce34,#ee2a7b 55%,#6228d7);border-color:rgba(255,255,255,.18);color:#fff}",

            ".mzk-sb-card.is-off{cursor:default;opacity:.72}",
            ".mzk-sb-card.is-off:hover{transform:none;border-color:var(--mzk-b);box-shadow:none}",
            ".mzk-sb-card.is-off .mzk-sb-ic{filter:grayscale(.7)}",
            ".mzk-sb-soon{flex:0 0 auto;font-size:11px;font-weight:700;color:var(--mzk-m);border:1px solid var(--mzk-b);border-radius:999px;padding:2px 9px;background:rgba(174,185,201,.1);white-space:nowrap}",

            "body.light-mode .mzk-sb{--mzk-p:#fff;--mzk-p2:#fff;--mzk-t:#172033;--mzk-m:#586579;--mzk-g:#a77b20;--mzk-b:rgba(167,123,32,.22);",
            "background:linear-gradient(180deg,rgba(201,155,60,.09),rgba(201,155,60,0) 72%)}",
            "body.light-mode .mzk-sb-card{box-shadow:0 8px 20px rgba(35,45,65,.06)}",
            "body.light-mode .mzk-sb-card:hover{box-shadow:0 12px 26px rgba(35,45,65,.11)}",
            "body.light-mode .mzk-sb-wa .mzk-sb-ic{background:rgba(37,211,102,.14);border-color:rgba(18,140,74,.32);color:#128c4a}",
            "body.light-mode .mzk-sb-tt .mzk-sb-ic{background:rgba(17,24,39,.06);border-color:rgba(167,123,32,.2);color:#111827}",
            "body.light-mode .mzk-sb-soon{background:rgba(88,101,121,.08)}",

            "@media(max-width:640px){",
            ".mzk-sb{padding:24px 0 30px}",
            ".mzk-sb-in{width:min(900px,92%)}",
            ".mzk-sb-title{font-size:19px}",
            ".mzk-sb-sub{font-size:13px}",
            ".mzk-sb-grid{grid-template-columns:1fr;gap:10px}",
            ".mzk-sb-card{padding:12px 13px;gap:11px;border-radius:14px}",
            ".mzk-sb-ic{flex-basis:40px;width:40px;height:40px;border-radius:12px}",
            ".mzk-sb-ic svg{width:22px;height:22px}",
            ".mzk-sb-name{font-size:14px}",
            ".mzk-sb-desc{font-size:11.5px}",
            "}",

            "@media print{.mzk-sb{display:none !important}}",
            "@media (prefers-reduced-motion:reduce){.mzk-sb-card{transition:none}.mzk-sb-card:hover{transform:none}}"
        ].join("");
    }

    function addStyle() {
        if (document.getElementById("mzk-sb-style")) return;
        var style = document.createElement("style");
        style.id = "mzk-sb-style";
        style.textContent = css();
        (document.head || document.documentElement).appendChild(style);
    }

    function card(className, href, icon, name, desc, extra) {
        var tag = href ? "a" : "div";
        var attrs = href
            ? ' href="' + href + '" target="_blank" rel="noopener"'
            : ' aria-disabled="true"';
        return "<" + tag + ' class="mzk-sb-card ' + className + (href ? "" : " is-off") + '"' + attrs + ">" +
            '<span class="mzk-sb-ic">' + icon + "</span>" +
            '<span class="mzk-sb-txt">' +
            '<span class="mzk-sb-name"' + pair(name[0], name[1]) + ">" + name[0] + "</span>" +
            (typeof desc === "string"
                ? '<span class="mzk-sb-desc">' + desc + "</span>"
                : '<span class="mzk-sb-desc"' + pair(desc[0], desc[1]) + ">" + desc[0] + "</span>") +
            "</span>" +
            (extra || "") +
            "</" + tag + ">";
    }

    function build() {
        if (document.getElementById("mzk-social-bar")) return;
        if (!document.body) return;

        addStyle();

        var go = '<span class="mzk-sb-go">' + ICON_GO + "</span>";
        var soon = '<span class="mzk-sb-soon"' + pair(TXT.soon[0], TXT.soon[1]) + ">" + TXT.soon[0] + "</span>";

        var cards = card("mzk-sb-wa", WHATSAPP_URL, ICON_WA, TXT.waName, TXT.waDesc, go) +
            card("mzk-sb-tt", TIKTOK_URL, ICON_TT, TXT.ttName, TXT.ttDesc, go);

        if (INSTAGRAM_CARD) {
            cards += card("mzk-sb-ig", INSTAGRAM_URL || "", ICON_IG, TXT.igName, TXT.igDesc, INSTAGRAM_URL ? go : soon);
        }

        var wrap = document.createElement("section");
        wrap.className = "mzk-sb";
        wrap.id = "mzk-social-bar";
        wrap.setAttribute("aria-label", TXT.barLabel[0]);
        wrap.setAttribute("data-i18n-ar-label", TXT.barLabel[0]);
        wrap.setAttribute("data-i18n-en-label", TXT.barLabel[1]);
        wrap.innerHTML =
            '<div class="mzk-sb-in">' +
            '<div class="mzk-sb-head">' +
            '<span class="mzk-sb-eyebrow"' + pair(TXT.eyebrow[0], TXT.eyebrow[1]) + ">" + TXT.eyebrow[0] + "</span>" +
            '<h2 class="mzk-sb-title" data-i18n-html-en="' + TXT.titleEn + '" data-ar-html="' + TXT.titleAr + '">' + TXT.titleAr + "</h2>" +
            '<p class="mzk-sb-sub"' + pair(TXT.sub[0], TXT.sub[1]) + ">" + TXT.sub[0] + "</p>" +
            "</div>" +
            '<div class="mzk-sb-grid">' + cards + "</div>" +
            "</div>";

        /* الترتيب المطلوب: الكروت ← تابعنا ← الفوتر (مش تحت الفوتر) */
        var footer = document.querySelector("body > footer") || document.querySelector("footer");
        if (footer && footer.parentNode) footer.parentNode.insertBefore(wrap, footer);
        else document.body.appendChild(wrap);
    }

    // اللغة: الشريط بيتبع لغة الموقع (عربي / إنجليزي) وبيتبدّل معاها
    function applyLang() {
        var wrap = document.getElementById("mzk-social-bar");
        if (!wrap) return;
        var isEn = lang() === 1;

        wrap.setAttribute("aria-label", isEn ? TXT.barLabel[1] : TXT.barLabel[0]);

        var title = wrap.querySelector(".mzk-sb-title");
        if (title) title.innerHTML = isEn ? TXT.titleEn : TXT.titleAr;

        var nodes = wrap.querySelectorAll("[data-i18n-en]");
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            var ar = el.getAttribute("data-i18n-ar");
            var en = el.getAttribute("data-i18n-en");
            if (ar === null) continue;
            el.textContent = isEn ? en : ar;
        }
    }

    function start() {
        build();
        applyLang();
    }

    // الملف ممكن يتحمّل من theme.js بدري، فبنستنى الـ body لو لسه مفيش
    if (document.body) {
        start();
    } else if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

    // أي تبديل لغة بعد كده
    window.addEventListener("site:lang", applyLang);
    window.addEventListener("storage", function (e) {
        if (e.key === "site.lang") setTimeout(applyLang, 0);
    });
})();
