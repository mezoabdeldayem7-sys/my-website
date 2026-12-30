/* ==========================================================
   أيقونة البحث — مذكرة
   بتحط زرار بحث في هيدر كل صفحة، بنفس شكل زرار القائمة ☰
   بالظبط، وبيودّي على search.html.
   بتتحمّل من theme.js فمش محتاجة تعديل في أي صفحة.
   ========================================================== */
(function () {
  "use strict";
  if (window.__mzkSearchIcon) return;
  window.__mzkSearchIcon = 1;

  var here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  if (here === "search.html" || here === "admin.html" || here === "auth.html" ||
      here === "maintenance.html" || here === "404.html" || here === "signed-out.html") return;

  var CSS = [
    ".mzk-search-btn{display:inline-flex;align-items:center;justify-content:center;",
    "width:42px;height:42px;padding:0;flex:0 0 auto;border-radius:12px;",
    "border:1px solid rgba(233,196,106,.35);background:rgba(233,196,106,.08);",
    "color:#e9c46a;text-decoration:none;cursor:pointer;transition:.18s;",
    "-webkit-tap-highlight-color:transparent}",
    ".mzk-search-btn:hover,.mzk-search-btn:focus-visible{background:rgba(233,196,106,.18);outline:none}",
    ".mzk-search-btn svg{display:block;pointer-events:none}",
    "body.light-mode .mzk-search-btn{color:#8a6410;border-color:rgba(138,100,16,.35);background:rgba(138,100,16,.07)}",
    "body.light-mode .mzk-search-btn:hover{background:rgba(138,100,16,.14)}",
    "@media(max-width:480px){.mzk-search-btn{width:38px;height:38px;border-radius:11px}}",
    "@media print{.mzk-search-btn{display:none!important}}"
  ].join("");

  function style() {
    if (document.getElementById("mzk-search-css")) return;
    var st = document.createElement("style");
    st.id = "mzk-search-css";
    st.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(st);
  }

  function make() {
    var a = document.createElement("a");
    a.id = "mzk-search-btn";
    a.className = "mzk-search-btn";
    a.href = "search.html";
    a.setAttribute("aria-label", "بحث في الموقع");
    a.setAttribute("title", "بحث في الموقع");
    a.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>';
    return a;
  }

  /* المكان المفضّل: جوه مجموعة الهيدر اللي فيها ☰ وصورة الحساب */
  function target() {
    var group = document.querySelector(".mzk-nav-group");
    if (group) return { host: group, before: group.firstChild };
    var host = document.querySelector(".nav-tools") ||
               document.querySelector(".header-actions") ||
               document.querySelector(".top-actions");
    if (host) return { host: host, before: host.firstChild };
    var nav = document.querySelector("header nav");
    if (nav) return { host: nav, before: nav.firstChild };
    var header = document.querySelector("header");
    if (header && !/hero/i.test(String(header.className || ""))) return { host: header, before: null };
    return null;
  }

  function place() {
    try {
      var t = target();
      if (!t) return false;
      var btn = document.getElementById("mzk-search-btn") || make();
      if (btn.parentNode !== t.host || t.host.firstElementChild !== btn) {
        t.host.insertBefore(btn, t.before);
      }
      return true;
    } catch (e) { return false; }
  }

  function boot() {
    style();
    place();
    /* auth.js بيبني الهيدر بعدنا أحيانًا (☰ + صورة الحساب) → بننقل الزرار معاه */
    [250, 600, 1200, 2200, 4000].forEach(function (ms) { setTimeout(place, ms); });
    try {
      if (typeof MutationObserver === "function") {
        var mo = new MutationObserver(function () { place(); });
        mo.observe(document.documentElement, { childList: true, subtree: true });
        setTimeout(function () { mo.disconnect(); }, 12000);
      }
    } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
