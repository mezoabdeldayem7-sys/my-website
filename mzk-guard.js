/* ============================================================
   حماية العرض — مذكرة
   سكريبت واحد بيشتغل على صفحات الطالب:

   ١) علامة مائية: اسم الطالب ورقمه (أو «مذكرة» لو مش مسجّل)
      متكررين بزاوية خفيفة، ثابتين على الشاشة (fixed) —
      مش بيتحركوا مع السكرول، ومش بيمنعوا أي كليك.
   ٢) منع النسخ/الحفظ: كليك يمين، سحب الصور، تحديد النص،
      و Ctrl/Cmd + C / S / A.
      الحقول اللي الطالب بيكتب فيها (input/textarea/select/
      contenteditable والكود) بتفضل شغالة عادي.
   ٣) تعميم الصفحة: لو التاب اتخفي أو الشباك فقد التركيز،
      بيتغطى بفلتر blur + الشعار، وبيرجع أول ما يرجع.

   الأدمن مستثنى تمامًا: أي حساب موجود في admin_users
   مبيشوفش علامة مائية ولا بيتعمله أي منع.
   الطباعة مش بتتلمس: علامة الطباعة واللوجو بتوع
   print-watermark.css زي ما هما.
   ============================================================ */
(function () {
  "use strict";

  if (window.__MZK_GUARD__) return;
  window.__MZK_GUARD__ = true;

  /* صفحات مش للطالب: نتجاهلها تمامًا */
  var page = (location.pathname.split("/").pop() || "").toLowerCase();
  if (/^(admin|auth|logout|maintenance|404)\.html?$/.test(page)) return;
  if (document.documentElement.getAttribute("data-mzk-guard") === "off") return;

  var STORE = "mzk.auth.v1";
  var CACHE_KEY = "mzk.guard.v1";
  var CACHE_TTL = 6 * 60 * 60 * 1000;      /* الاسم/الرقم/صفة الأدمن بتتخزن ٦ ساعات */
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var FALLBACK = "مذكرة";

  var WM_ID = "mzk-wm-layer";
  var VEIL_ID = "mzk-guard-veil";

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }

  /* ---------------- الستايل ---------------- */

  function injectStyle() {
    if (document.getElementById("mzk-guard-style")) return;
    var css = ""
      + "#" + WM_ID + "{position:fixed;inset:0;z-index:2147483000;pointer-events:none;"
      + "background-repeat:repeat;background-position:0 0;opacity:.085;"
      + "mix-blend-mode:difference;contain:strict}"
      + "#" + VEIL_ID + "{position:fixed;inset:0;z-index:2147483001;display:none;"
      + "align-items:center;justify-content:center;flex-direction:column;gap:14px;"
      + "background:rgba(9,12,18,.62);backdrop-filter:blur(18px) saturate(.6);"
      + "-webkit-backdrop-filter:blur(18px) saturate(.6);font-family:inherit;"
      + "text-align:center;padding:24px;direction:rtl}"
      + "#" + VEIL_ID + ".on{display:flex}"
      + "#" + VEIL_ID + " .mzk-veil-logo{width:74px;height:74px;border-radius:20px;"
      + "background:rgba(255,255,255,.10);border:1px solid rgba(233,196,106,.45);"
      + "display:flex;align-items:center;justify-content:center;font-size:30px;"
      + "color:#e9c46a;font-weight:800}"
      + "#" + VEIL_ID + " .mzk-veil-title{margin:0;color:#f4f6fa;font-size:19px;font-weight:800}"
      + "#" + VEIL_ID + " .mzk-veil-sub{margin:0;color:#b9c3d1;font-size:13.5px;line-height:1.9;max-width:320px}"
      + "html.mzk-guard-noselect, html.mzk-guard-noselect body{-webkit-user-select:none;"
      + "-moz-user-select:none;user-select:none;-webkit-touch-callout:none}"
      + "html.mzk-guard-noselect input,html.mzk-guard-noselect textarea,"
      + "html.mzk-guard-noselect select,html.mzk-guard-noselect option,"
      + "html.mzk-guard-noselect [contenteditable],html.mzk-guard-noselect [contenteditable] *,"
      + "html.mzk-guard-noselect pre,html.mzk-guard-noselect pre *,"
      + "html.mzk-guard-noselect code,html.mzk-guard-noselect code *,"
      + "html.mzk-guard-noselect .mzk-in,html.mzk-guard-noselect .mzk-field input"
      + "{-webkit-user-select:text;-moz-user-select:text;user-select:text}"
      + "html.mzk-guard-noselect img{-webkit-user-drag:none}"
      + "@media print{#" + WM_ID + "{display:none!important}#" + VEIL_ID + "{display:none!important}}";

    var st = document.createElement("style");
    st.id = "mzk-guard-style";
    st.appendChild(document.createTextNode(css));
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------------- العلامة المائية ---------------- */

  var wmEl = null;
  var currentLabel = "";

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* بلاطة SVG واحدة بتتكرر — أخف من canvas ومن عنصر لكل كلمة */
  function tileUrl(label) {
    var text = String(label || FALLBACK).slice(0, 60);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220">'
      + '<text x="180" y="118" text-anchor="middle" direction="rtl" '
      + 'transform="rotate(-27 180 110)" '
      + 'font-family="Segoe UI, Tahoma, Arial, sans-serif" font-size="15" '
      + 'font-weight="700" fill="#ffffff">' + esc(text) + '</text>'
      + '</svg>';
    return 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) + '")';
  }

  function paint(label) {
    if (!document.body) return;
    if (!wmEl) {
      wmEl = document.createElement("div");
      wmEl.id = WM_ID;
      wmEl.setAttribute("aria-hidden", "true");
      wmEl.setAttribute("dir", "rtl");
      document.body.appendChild(wmEl);
    }
    currentLabel = label;
    wmEl.style.backgroundImage = tileUrl(label);
  }

  function readCache(uid) {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || !c.at) return null;
      if (uid && c.id && c.id !== uid) return null;
      if (Date.now() - c.at > CACHE_TTL) return null;
      return c;
    } catch (e) { return null; }
  }

  function writeCache(obj) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function labelFrom(name, phone) {
    var n = String(name || "").trim();
    var p = String(phone || "").trim();
    if (!n && !p) return FALLBACK;
    if (n && p) return n + " · " + p;
    return n || p;
  }

  function getJson(path, token) {
    return fetch(SUPABASE_URL + path, {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token }
    }).then(function (r) { return r.ok ? r.json() : null; });
  }

  /* ---------------- منع النسخ والحفظ ---------------- */

  function isEditable(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if (el.isContentEditable) return true;
    if (tag === "PRE" || tag === "CODE") return true;
    return !!(el.closest && el.closest("input,textarea,select,[contenteditable],pre,code"));
  }

  function blockKeys() {
    document.addEventListener("keydown", function (ev) {
      if (!ev || !(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
      var k = String(ev.key || "").toLowerCase();
      if (k !== "c" && k !== "s" && k !== "a") return;
      /* جوه حقل كتابة؟ سيبها للطالب */
      if (isEditable(ev.target)) return;
      ev.preventDefault();
      ev.stopPropagation();
    }, true);
  }

  function blockPointer() {
    document.addEventListener("contextmenu", function (ev) {
      if (isEditable(ev.target)) return;
      ev.preventDefault();
    }, true);

    document.addEventListener("dragstart", function (ev) {
      if (ev.target && ev.target.tagName === "IMG") ev.preventDefault();
    }, true);
  }

  /* ---------------- التعميم عند الخروج ---------------- */

  var veil = null;
  var printing = false;

  function buildVeil() {
    if (veil || !document.body) return veil;
    veil = document.createElement("div");
    veil.id = VEIL_ID;
    veil.setAttribute("dir", "rtl");
    veil.innerHTML =
      '<div class="mzk-veil-logo">م</div>' +
      '<h2 class="mzk-veil-title">الصفحة متوقفة مؤقتًا</h2>' +
      '<p class="mzk-veil-sub">ارجع للتاب عشان تكمّل. المحتوى مش بيظهر بره الصفحة.</p>';
    document.body.appendChild(veil);
    return veil;
  }

  function showVeil() {
    if (printing) return;
    if (!buildVeil()) return;
    veil.classList.add("on");
  }

  function hideVeil() {
    if (veil) veil.classList.remove("on");
  }

  function watchFocus() {
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) showVeil(); else hideVeil();
    });
    window.addEventListener("blur", function () { showVeil(); });
    window.addEventListener("focus", function () { hideVeil(); });
    /* الطباعة مسموحة: منعرضش التعميم وقتها */
    window.addEventListener("beforeprint", function () { printing = true; hideVeil(); });
    window.addEventListener("afterprint", function () {
      printing = false;
      if (document.hidden) showVeil();
    });
  }

  /* ---------------- التشغيل ---------------- */

  function enableProtection(label) {
    injectStyle();
    document.documentElement.classList.add("mzk-guard-noselect");
    paint(label || FALLBACK);
    blockKeys();
    blockPointer();
    watchFocus();
  }

  function start() {
    var s = readSession();

    /* مش مسجّل: العلامة المائية باسم الموقع */
    if (!s) { enableProtection(FALLBACK); return; }

    var uid = (s.user && s.user.id) || "";
    var cached = readCache(uid);
    if (cached && typeof cached.admin === "boolean") {
      if (cached.admin) return;                     /* أدمن: مفيش أي حماية */
      enableProtection(cached.label || FALLBACK);
      return;
    }

    /* أول زيارة: نتأكد إنه مش أدمن الأول، وبعدين نرسم */
    getJson("/rest/v1/admin_users?select=user_id&user_id=eq." + encodeURIComponent(uid), s.access_token)
      .then(function (rows) {
        if (rows && rows.length) {
          writeCache({ id: uid, admin: true, at: Date.now() });
          return;                                    /* أدمن: مفيش أي حماية */
        }
        var name = (s.user && s.user.full_name) || "";
        enableProtection(labelFrom(name, ""));
        return getJson("/rest/v1/profiles?select=full_name,phone&id=eq." + encodeURIComponent(uid), s.access_token)
          .then(function (prof) {
            var p = prof && prof[0];
            if (!p) { writeCache({ id: uid, admin: false, label: currentLabel, at: Date.now() }); return; }
            var label = labelFrom(p.full_name || name, p.phone);
            if (label !== currentLabel) paint(label);
            writeCache({ id: uid, admin: false, label: label, at: Date.now() });
          });
      })
      .catch(function () {
        /* الشبكة وقعت: نحمي (الأأمن) باللي عندنا */
        enableProtection(labelFrom(s.user && s.user.full_name, ""));
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
