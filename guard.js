/* ==========================================================
 حارس الحساب — مذكرة
 الموقع كله محتاج حساب. السكربت ده أول حاجة بتتحمّل في <head>
 فبيخفي الصفحة قبل ما تترسم، ويتأكد من الجلسة، وبعد كده:
 - مفيش جلسة  → يودّي على auth.html ويرجّع لنفس الصفحة بعد الدخول
 - حساب موقوف → شاشة «حسابك موقوف» بدل الصفحة
 - حساب نشط   → يظهر الصفحة عادي
 المفتاح اللي هنا هو المفتاح العام (publishable) بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var RETURN_KEY = "mzk.returnTo";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var TIMEOUT = 8000;

  var root = document.documentElement;
  try { root.style.visibility = "hidden"; } catch (e) {}

  function reveal() {
    try { root.style.visibility = ""; } catch (e) {}
  }

  /* ---------------- الجلسة ---------------- */

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }

  function saveSession(data) {
    if (!data || !data.access_token) return null;
    var user = data.user || {};
    var s = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || "",
      expires_at: Date.now() + ((data.expires_in || 3600) * 1000) - 60000,
      user: {
        id: user.id || "",
        email: user.email || "",
        full_name: (user.user_metadata && user.user_metadata.full_name) || ""
      }
    };
    try { localStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {}
    return s;
  }

  function clearSession() {
    try { localStorage.removeItem(STORE); } catch (e) {}
    try { localStorage.removeItem("mzk.statusAt"); } catch (e) {}
  }

  /* ---------------- الاتصال ---------------- */

  function call(path, token, body) {
    var ctrl = null;
    var timer = null;
    var opts = {
      method: body === null ? "GET" : "POST",
      headers: {
        "apikey": SUPABASE_KEY,
        "Content-Type": "application/json"
      }
    };
    if (token) opts.headers.Authorization = "Bearer " + token;
    if (body !== null) opts.body = JSON.stringify(body || {});

    if (typeof AbortController === "function") {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, TIMEOUT);
    }

    return fetch(SUPABASE_URL + path, opts).then(function (res) {
      if (timer) clearTimeout(timer);
      return res;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function refresh(session) {
    if (!session || !session.refresh_token) return Promise.resolve(null);
    return call("/auth/v1/token?grant_type=refresh_token", null, { refresh_token: session.refresh_token })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json().then(function (data) { return saveSession(data); });
      }, function () { return null; });
  }

  function statusOf(res) {
    if (!res.ok) return null;
    return res.text().then(function (text) {
      if (text.indexOf("banned") !== -1) return "banned";
      return "active";
    }, function () { return null; });
  }

  function check(session) {
    return call("/rest/v1/rpc/my_account_status", session.access_token, {}).then(function (res) {
      if (res.status === 401) {
        return refresh(session).then(function (next) {
          if (!next) { clearSession(); goAuth(); return "redirect"; }
          return call("/rest/v1/rpc/my_account_status", next.access_token, {})
            .then(statusOf, function () { return null; });
        });
      }
      return statusOf(res);
    }, function () { return null; });
  }

  /* ---------------- التحويل ---------------- */

  function goAuth() {
    try {
      var here = location.pathname.split("/").pop() || "index.html";
      here += location.search || "";
      if (here.indexOf("auth.html") === -1) sessionStorage.setItem(RETURN_KEY, here);
    } catch (e) {}
    location.replace("auth.html");
  }

  /* ---------------- شاشة الإيقاف ---------------- */

  var BAN_CSS = [
    "html.mzk-ban-on,html.mzk-ban-on body{background:#080b11!important;overflow:hidden!important}",
    "html.mzk-ban-on body{visibility:hidden!important}",
    ".mzk-ban-wrap{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;",
    "padding:20px;background:#080b11;direction:rtl;visibility:visible!important;",
    "font-family:Cairo,Tajawal,system-ui,-apple-system,'Segoe UI',sans-serif}",
    ".mzk-ban-card{width:min(520px,100%);box-sizing:border-box;background:#111824;text-align:center;",
    "border:1px solid rgba(233,196,106,.22);border-radius:22px;padding:34px 24px 30px;",
    "box-shadow:0 26px 70px rgba(0,0,0,.55)}",
    ".mzk-ban-ico{width:66px;height:66px;margin:0 auto 16px;border-radius:50%;display:flex;align-items:center;",
    "justify-content:center;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.30)}",
    ".mzk-ban-card h1{margin:0 0 10px;font-size:24px;line-height:1.4;color:#e9c46a;font-weight:800}",
    ".mzk-ban-card p{margin:0 0 22px;font-size:14.5px;line-height:1.9;color:#aeb9c9}",
    ".mzk-ban-out{font-family:inherit;font-size:14px;font-weight:700;color:#1a1206;background:#e9c46a;",
    "border:0;border-radius:12px;padding:12px 26px;cursor:pointer;transition:.18s}",
    ".mzk-ban-out:hover{background:#f0d489}"
  ].join("");

  var BAN_ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e9c46a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="2.5"></rect><path d="M8 10V7.5a4 4 0 0 1 8 0V10"></path><path d="M12 14.5v2.2"></path></svg>';

  function bannedScreen() {
    var paint = function () {
      try {
        var style = document.createElement("style");
        style.id = "mzk-ban-style";
        style.textContent = BAN_CSS;
        (document.head || root).appendChild(style);
        root.className = (root.className ? root.className + " " : "") + "mzk-ban-on";

        var wrap = document.createElement("div");
        wrap.className = "mzk-ban-wrap";
        wrap.setAttribute("role", "alertdialog");
        wrap.innerHTML = '<div class="mzk-ban-card">' +
          '<div class="mzk-ban-ico">' + BAN_ICON + "</div>" +
          "<h1>حسابك موقوف</h1>" +
          "<p>حسابك موقوف على مذكرة، فمش هتقدر تفتح أي صفحة في الموقع. كلّم إدارة الموقع لو محتاج تعرف السبب.</p>" +
          '<button type="button" class="mzk-ban-out" id="mzk-ban-out">تسجيل الخروج</button>' +
          "</div>";

        root.appendChild(wrap);

        var out = wrap.querySelector("#mzk-ban-out");
        if (out) {
          out.addEventListener("click", function () {
            out.disabled = true;
            clearSession();
            try { sessionStorage.removeItem(RETURN_KEY); } catch (e) {}
            location.replace("auth.html");
          });
        }
        reveal();
      } catch (e) { reveal(); }
    };
    if (document.body) paint();
    else document.addEventListener("DOMContentLoaded", paint);
  }

  /* ---------------- التشغيل ---------------- */

  var session = readSession();
  if (!session) {
    goAuth();
    return;
  }

  check(session).then(function (state) {
    if (state === "banned") { bannedScreen(); return; }
    if (state === "redirect") return;
    reveal();
  }, function () { reveal(); });
})();
