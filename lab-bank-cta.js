/* ==========================================================
 زرار «افتح بنك الأسئلة» في صفحات المعمل — مذكرة
 بيتحمّل في lab.html و biology-lab.html. بيقرأ حالة الطالب من
 نفس جلسة الموقع: لو البنك مفتوح ليه بيسيبه يفتحه، ولو مش مفتوح
 بيحوّله على صفحة الدفع بتاعة البنك (اللي هي نفس صفحة البنك).
 المفتاح هنا هو المفتاح العام (publishable) بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";

  var ICON_BOOK = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#161009" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v13.5"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M8 7h8"/><path d="M8 11h5"/></svg>';
  var ICON_LOCK = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#161009" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>';

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }

  function call(path, token, body) {
    var ctrl = null, timer = null;
    var opts = { method: "POST", headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" } };
    if (token) opts.headers.Authorization = "Bearer " + token;
    opts.body = JSON.stringify(body || {});
    if (typeof AbortController === "function") {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 10000);
    }
    return fetch(SUPABASE_URL + path, opts).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) {}
        return { ok: res.ok, status: res.status, data: data };
      });
    }, function () { if (timer) clearTimeout(timer); return null; });
  }

  function setLabel(link, icon, text) {
    link.innerHTML = icon + '<span class="mzk-bank-cta-t">' + text + "</span>";
  }

  function boot() {
    var box = document.getElementById("mzkBankCta");
    if (!box) return;
    var link = box.querySelector("a");
    if (!link) return;
    var scope = box.getAttribute("data-bank") || "";
    if (!scope) return;

    var s = readSession();
    if (!s) return;  /* مش مسجل: الحارس بيحوّله لتسجيل الدخول */

    call("/rest/v1/rpc/my_access", s.access_token, { p_scope: scope }).then(function (res) {
      if (!res || !res.ok || !res.data) return;   /* مشكلة شبكة؟ الزرار بيفضل زي ما هو */
      var d = res.data || {};
      var open = (d.paid === false) || (d.active === true);
      if (open) {
        setLabel(link, ICON_BOOK, "افتح بنك الأسئلة");
        link.setAttribute("aria-label", "افتح بنك الأسئلة");
        box.setAttribute("data-state", "open");
      } else {
        setLabel(link, ICON_LOCK, "اشترك في بنك الأسئلة");
        link.setAttribute("aria-label", "اشترك في بنك الأسئلة — صفحة الدفع");
        box.setAttribute("data-state", "locked");
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
