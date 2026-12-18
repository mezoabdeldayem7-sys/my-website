/* ==========================================================
 أسئلة بنوك مذكرة — بتيجي من قاعدة البيانات بعد التأكد من الفتح
 الصفحة نفسها مفيهاش ولا سؤال. المفتاح هنا هو المفتاح العام بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";

  var scope = (location.pathname.split("/").pop() || "").replace(/\.html?$/i, "");
  if (!/question-bank$/.test(scope)) return;

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }

  function boxes() { return [].slice.call(document.querySelectorAll(".bank-items")); }

  /* الأقسام الجديدة (data-hide-empty) تفضل مخفية لحد ما أسئلتها تنزل */
  function tidyEmpty() {
    [].slice.call(document.querySelectorAll(".bank-items[data-hide-empty]")).forEach(function (b) {
      var empty = !b.children.length ||
        (b.children.length === 1 && b.firstElementChild.classList.contains("bank-loading"));
      var head = b.previousElementSibling;
      if (head && (/^H[1-6]$/.test(head.tagName) || String(head.className || "").indexOf("section-heading") > -1)) {
        head.style.display = empty ? "none" : "";
      }
      var wrap = b.closest ? b.closest("section") : null;
      if (wrap && wrap.querySelectorAll(".bank-items").length === 1) {
        wrap.style.display = empty ? "none" : "";
      }
    });
  }

  function clearLoading() {
    boxes().forEach(function (b) {
      var l = b.querySelector(".bank-loading");
      if (l) l.parentNode.removeChild(l);
    });
  }

  function fail() {
    clearLoading();
    boxes().forEach(function (b) {
      b.innerHTML = '<p style="color:var(--muted);font-size:14px">مش قادر أحمّل الأسئلة دلوقتي. حدّث الصفحة وجرّب تاني.</p>';
    });
  }

  function fill(rows) {
    var bySection = {};
    rows.forEach(function (r) {
      if (!r || !r.html) return;
      (bySection[r.section] = bySection[r.section] || []).push(r.html);
    });
    var painted = 0;
    boxes().forEach(function (b) {
      var list = bySection[b.getAttribute("data-section")] || [];
      if (list.length) { b.innerHTML = list.join(""); painted += list.length; }
      else { b.innerHTML = ""; }
    });
    tidyEmpty();
    return painted;
  }

  function run() {
    var s = readSession();
    if (!s) { clearLoading(); tidyEmpty(); return; }

    fetch(SUPABASE_URL + "/rest/v1/rpc/get_bank_items", {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
        Authorization: "Bearer " + s.access_token
      },
      body: JSON.stringify({ p_scope: scope })
    }).then(function (res) {
      if (res.status === 401) { location.href = "auth.html"; return null; }
      if (!res.ok) { fail(); return null; }
      return res.json();
    }).then(function (rows) {
      if (!rows) return;
      if (!Array.isArray(rows)) { fail(); return; }
      clearLoading();
      fill(rows);
      try { document.dispatchEvent(new CustomEvent("bankItemsReady")); } catch (e) {}
    }).catch(function () { fail(); });
  }

  function boot() { tidyEmpty(); run(); }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("load", tidyEmpty);
  setTimeout(tidyEmpty, 1200);
  setTimeout(tidyEmpty, 2600);
})();

/* الشكل التفاعلي الموحد لكل البنوك (اختيار + صحح + شوف الإجابة) */
(function () {
  if (window.__MZK_BANK_INTERACTIVE_LOADER__) return;
  window.__MZK_BANK_INTERACTIVE_LOADER__ = true;
  if (document.querySelector('script[src*="bank-interactive.js"]')) return;
  var s = document.createElement("script");
  s.src = "bank-interactive.js?v=7";
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
