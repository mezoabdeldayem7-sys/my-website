/* التحديث التلقائي: الصفحة بتسأل السيرفر كل شوية لو فيه نسخة أحدث، ولو فيه بتحدّث نفسها.
   مفيش كاش أوف لاين ومفيش نسخة قديمة بتعيش. */
(function () {
  "use strict";
  if (window.__mzkLiveUpdate) return;
  window.__mzkLiveUpdate = 1;

  var EVERY = 120000;           /* فحص كل دقيقتين */
  var url = location.pathname + location.search;
  var first = null;
  var busyUntil = 0;

  function stamp() {
    return fetch(url, { method: "HEAD", cache: "no-store" })
      .then(function (r) {
        if (!r || !r.ok) return null;
        return (r.headers.get("etag") || "") + "|" + (r.headers.get("last-modified") || "");
      })
      .catch(function () { return null; });
  }

  function userBusy() {
    if (Date.now() < busyUntil) return true;
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    if (document.querySelector("dialog[open], .modal[style*='block'], #mzk-pay-modal:not([hidden])")) return true;
    return false;
  }

  function check() {
    if (document.hidden) return;
    stamp().then(function (s) {
      if (!s) return;
      if (first === null) { first = s; return; }
      if (s === first) return;
      if (userBusy()) { setTimeout(check, 20000); return; }   /* مش بنقطع الطالب وهو بيكتب */
      location.reload();
    });
  }

  /* أي تفاعل حديث يأجّل التحديث شوية */
  ["click", "keydown", "input"].forEach(function (ev) {
    document.addEventListener(ev, function () { busyUntil = Date.now() + 8000; }, { passive: true, capture: true });
  });

  window.addEventListener("load", function () { setTimeout(check, 3000); });
  setInterval(check, EVERY);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(check, 1500); });
})();
