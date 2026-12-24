/* ==========================================================
 مختصرات مذكرة — نص المختصر بييجي من قاعدة البيانات
 الصفحة نفسها مفيهاش ولا كلمة من المختصر. الدالة get_summary_page
 بترجع النص للطالب اللي اشتراكه فاتح بس (أو للأدمن).
 المفتاح اللي هنا هو المفتاح العام (publishable) بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";

  var host = document.getElementById("mzk-sum-body");
  if (!host) return;

  var slug = (location.pathname.split("/").pop() || "").toLowerCase().replace(/\.html?$/, "");

  function done() {
    try { document.dispatchEvent(new CustomEvent("mzk-sum-ready")); } catch (e) {}
  }
  function say(text) {
    host.innerHTML = '<p style="padding:56px 0;text-align:center;color:#aeb9c9;' +
      'font-size:15px;line-height:2">' + text + "</p>";
  }
  function readSession() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || "null");
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }

  var session = readSession();
  if (!session) { say("سجّل الدخول عشان تشوف المختصر."); done(); return; }

  var ctrl = null, timer = null;
  var opts = {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ p_slug: slug })
  };
  if (typeof AbortController === "function") {
    ctrl = new AbortController();
    opts.signal = ctrl.signal;
    timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 15000);
  }

  function fail() {
    say("مش قادر أحمّل المختصر دلوقتي. حدّث الصفحة وجرّب تاني.");
    done();
  }

  fetch(SUPABASE_URL + "/rest/v1/rpc/get_summary_page", opts).then(function (res) {
    if (timer) clearTimeout(timer);
    if (!res.ok) { fail(); return; }
    return res.text().then(function (text) {
      var d = null;
      try { d = text ? JSON.parse(text) : null; } catch (e) {}
      if (d && d.ok && d.body) { host.innerHTML = d.body; done(); return; }
      if (d && d.error === "locked") {
        say("المختصر ده مدفوع. افتحه من صفحة المختصرات.");
        done();
        return;
      }
      fail();
    }, fail);
  }, function () { if (timer) clearTimeout(timer); fail(); });
})();
