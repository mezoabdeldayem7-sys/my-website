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

  var finished = false;
  function done() {
    try { document.dispatchEvent(new CustomEvent("mzk-sum-ready")); } catch (e) {}
  }
  function finish(fn) {
    if (finished) return;
    finished = true;
    try { fn(); } catch (e) {}
    done();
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

  function fail() {
    finish(function () {
      say("مش قادر أحمّل المختصر دلوقتي. حدّث الصفحة وجرّب تاني.");
    });
  }

  /* التوكن اللي في الذاكرة ممكن يكون قديم (الجلسة بتتجدد مع تحميل الصفحة).
     بنسيب auth.js يجدده الأول، وبعدين نقرا النسخة الجديدة. */
  function refreshSession() {
    var fn = window.MzkAuth && window.MzkAuth.refresh;
    if (typeof fn !== "function") return Promise.resolve(readSession());
    return Promise.resolve().then(function () { return fn(); }).then(function (s) {
      return s && s.access_token ? s : readSession();
    }, function () { return readSession(); });
  }

  function needsRefresh(s) {
    return !s.expires_at || s.expires_at - 120000 <= Date.now();
  }

  function currentSession() {
    var s = readSession();
    if (!s) return Promise.resolve(null);
    if (needsRefresh(s)) return refreshSession();
    return Promise.resolve(s);
  }

  function call(token) {
    var ctrl = null, timer = null;
    var opts = {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: "Bearer " + token,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ p_slug: slug })
    };
    if (typeof AbortController === "function") {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 15000);
    }
    return fetch(SUPABASE_URL + "/rest/v1/rpc/get_summary_page", opts).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (text) {
        var d = null;
        try { d = text ? JSON.parse(text) : null; } catch (e) {}
        return { ok: res.ok, status: res.status, data: d };
      });
    });
  }

  function apply(r) {
    if (r && r.ok && r.data && r.data.ok && r.data.body) {
      finish(function () { host.innerHTML = r.data.body; });
      return true;
    }
    if (r && r.ok && r.data && r.data.error === "locked") {
      finish(function () { say("المختصر ده مدفوع. افتحه من صفحة المختصرات."); });
      return true;
    }
    return false;
  }

  /* لو الصفحة قعدت أكتر من ٢٥ ثانية من غير نتيجة، منسيبش الطالب على «بيتحمّل» */
  setTimeout(function () { if (!finished) fail(); }, 25000);

  currentSession().then(function (s) {
    if (!s) {
      finish(function () { say("سجّل الدخول عشان تشوف المختصر."); });
      return;
    }
    call(s.access_token).then(function (r) {
      if (apply(r)) return;
      /* 401 معناها إن التوكن كان قديم وقت التحميل: نجدده ونحاول مرة واحدة */
      if (r && r.status === 401) {
        return refreshSession().then(function (s2) {
          if (!s2) {
            finish(function () { say("سجّل الدخول عشان تشوف المختصر."); });
            return;
          }
          return call(s2.access_token).then(function (r2) {
            if (!apply(r2)) fail();
          }, fail);
        }, fail);
      }
      fail();
    }, fail);
  }, fail);
})();
