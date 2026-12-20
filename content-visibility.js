/* ==========================================================
   ظهور المحتوى — مذكرة
   بيقرا من content_items الصفحات اللي حالتها مش «منشور»
   (اتخفت من لوحة الأدمن) وبيمنع فتحها للزائر، وبيشيل
   لينكاتها من صفحات القوائم. المفتاح هنا عام (publishable) بس.
   ========================================================== */
(function () {
  "use strict";

  var SB_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SB_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var here = (location.pathname.split("/").pop() || "index.html");

  function showHidden() {
    try {
      document.documentElement.setAttribute("data-content-hidden", "1");
      var host = document.querySelector("main") || document.body;
      var box = document.createElement("section");
      box.className = "content-hidden-box";
      box.setAttribute("dir", "rtl");
      box.style.cssText = "max-width:640px;margin:60px auto;padding:26px 22px;border:1px solid rgba(233,196,106,.35);border-radius:18px;background:#131c2c;color:#eef1f6;font-family:Tahoma,Arial,sans-serif;text-align:center;line-height:2";
      box.innerHTML =
        '<div style="font-size:34px;margin-bottom:8px">🔒</div>' +
        '<h2 style="margin:0 0 8px;font-size:20px;color:#e9c46a">الصفحة دي مش متاحة دلوقتي</h2>' +
        '<p style="margin:0;color:#c9d3e4;font-size:14px">المحتوى ده متوقف مؤقتًا. جرّب ترجع للصفحة الرئيسية وتكمل من قسم تاني.</p>' +
        '<p style="margin-top:14px"><a href="index.html" style="display:inline-block;padding:10px 18px;border-radius:12px;background:#e9c46a;color:#141008;text-decoration:none;font-weight:bold">الرجوع للرئيسية</a></p>';
      if (host) {
        while (host.firstChild) host.removeChild(host.firstChild);
        host.appendChild(box);
      }
    } catch (e) {}
  }

  function hideLinks(set) {
    try {
      var links = document.querySelectorAll("a[href]");
      for (var i = 0; i < links.length; i += 1) {
        var raw = (links[i].getAttribute("href") || "").split("#")[0].split("?")[0];
        var name = raw.split("/").pop();
        if (!name || !set[name]) continue;
        var holder = links[i].closest ? links[i].closest(".card, .lesson-card, .subject-card, li, article") : null;
        if (holder) holder.style.display = "none";
        else links[i].style.display = "none";
      }
    } catch (e) {}
  }

  function run() {
    try {
      fetch(SB_URL + "/rest/v1/rpc/public_hidden_pages", {
        method: "POST",
        headers: { "apikey": SB_KEY, "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store"
      }).then(function (res) {
        if (!res.ok) return null;
        return res.json();
      }).then(function (list) {
        if (!Array.isArray(list) || !list.length) return;
        var set = {};
        list.forEach(function (u) { if (u) set[String(u).split("/").pop()] = 1; });
        if (set[here]) { showHidden(); return; }
        hideLinks(set);
      }).catch(function () {});
    } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
  else run();
})();
