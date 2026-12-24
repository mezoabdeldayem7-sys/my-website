/* ==========================================================
 حارس الحساب — مذكرة
 الموقع كله محتاج حساب. السكربت ده أول حاجة بتتحمّل في <head>
 فبيخفي الصفحة قبل ما تترسم، ويتأكد من الجلسة، وبعد كده:
 - مفيش جلسة  → يودّي على auth.html ويرجّع لنفس الصفحة بعد الدخول
 - حساب موقوف → شاشة «حسابك موقوف» بدل الصفحة
 - حساب نشط   → يظهر الصفحة عادي
 - أثناء الفحص → شاشة «بنتأكد من حسابك…»
 - الفحص فشل  → شاشة «مش قادرين نتأكد من حسابك» بزر إعادة محاولة
                (مابنفتحش الصفحة بالشك لحد ما نتأكد)
 وبعد ما الصفحة تفتح، الحارس بيعيد الفحص كل دقيقة (وكمان لما
 المستخدم يرجع للتاب) عشان الحظر ياخد مفعوله فورًا.
 المفتاح اللي هنا هو المفتاح العام (publishable) بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var RETURN_KEY = "mzk.returnTo";
  var TITLE_KEY = "mzk.returnTitle";
  var DESC_KEY = "mzk.returnDesc";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var TIMEOUT = 8000;

  var CHECK_EVERY = 60000;      /* فحص دوري كل دقيقة */
  var TICK = 15000;             /* كل ما التايمر يصحى يشوف الدقيقة عدت ولا لأ */
  var VISIBLE_MIN_GAP = 20000;  /* مش بنعيد الفحص عند الرجوع للتاب قبل ٢٠ ثانية */
  var RETRY_DELAYS = [700, 1800, 3500]; /* محاولات إضافية لو الشبكة وقعت */

  var root = document.documentElement;
  try { root.style.visibility = "hidden"; } catch (e) {}

  function reveal() {
    try { root.style.visibility = ""; } catch (e) {}
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* ---------------- الجلسة ---------------- */

  function readRaw() {
    var raw = null;
    try { raw = localStorage.getItem(STORE); } catch (e) { raw = null; }
    if (raw) return raw;
    try { raw = sessionStorage.getItem(STORE); } catch (e) { raw = null; }
    return raw;
  }

  function readSession() {
    try {
      var raw = readRaw();
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }

  /* الجلسة بتتحفظ في نفس المكان اللي اتحفظت فيه وقت الدخول:
     localStorage لو «تذكرني» مفعّل، sessionStorage لو مش مفعّل */
  function storeForSession() {
    try {
      if (sessionStorage.getItem(STORE) && !localStorage.getItem(STORE)) return sessionStorage;
    } catch (e) {}
    return localStorage;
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
    try {
      var store = storeForSession();
      store.setItem(STORE, JSON.stringify(s));
      if (store === sessionStorage) localStorage.removeItem(STORE);
      else sessionStorage.removeItem(STORE);
    } catch (e) {}
    return s;
  }

  function clearSession() {
    try { localStorage.removeItem(STORE); } catch (e) {}
    try { sessionStorage.removeItem(STORE); } catch (e) {}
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

  /* ---------------- تجديد الجلسة (قفل واحد مع auth.js والتابات) ---------------- */

  var REFRESH_LOCK = "mzk.refresh.lock";
  var LOCK_TTL = 12000;
  var REFRESH_MARGIN = 5 * 60 * 1000;

  function acquireLock() {
    try {
      var cur = localStorage.getItem(REFRESH_LOCK);
      if (cur) {
        var at = Number(String(cur).split("|")[0] || 0);
        if (at && Date.now() - at < LOCK_TTL) return null;
      }
      var mine = Date.now() + "|" + Math.random().toString(36).slice(2);
      localStorage.setItem(REFRESH_LOCK, mine);
      return mine;
    } catch (e) { return "nolock"; }
  }

  function releaseLock(mine) {
    if (!mine || mine === "nolock") return;
    try {
      if (String(localStorage.getItem(REFRESH_LOCK)) === mine) localStorage.removeItem(REFRESH_LOCK);
    } catch (e) {}
  }

  function usable(s) {
    return !!(s && s.access_token && (!s.expires_at || s.expires_at > Date.now()));
  }

  function refresh(session, depth) {
    if (!session || !session.refresh_token) return Promise.resolve(null);
    depth = depth || 0;
    var mine = acquireLock();
    if (!mine) {
      if (depth >= 8) return Promise.resolve(null);
      return wait(350).then(function () {
        var stored = readSession();
        if (usable(stored) && stored.access_token !== session.access_token) return stored;
        return refresh(session, depth + 1);
      });
    }
    var raced = readSession();
    if (usable(raced) && raced.access_token !== session.access_token) {
      releaseLock(mine);
      return Promise.resolve(raced);
    }
    return call("/auth/v1/token?grant_type=refresh_token", null, { refresh_token: session.refresh_token })
      .then(function (res) {
        releaseLock(mine);
        if (res.ok) return res.json().then(function (data) { return saveSession(data); });
        /* ٤٠٠/٤٠١ معناها التوكن اترفض فعلاً → الجلسة خلصت.
           أي رد تاني (سيرفر/شبكة) مش معناه إن الطالب خرج، فممنوع
           نمسح جلسته عشان غلطة مؤقتة. */
        if (res.status === 400 || res.status === 401) return null;
        throw new Error("refresh failed " + res.status);
      }, function (err) {
        releaseLock(mine);
        throw err;
      });
  }

  /* لو التوكن قرّب يخلص، بنجدده قبل ما الصفحة تحتاجه */
  function ensureFresh(session) {
    if (!session || !session.expires_at) return Promise.resolve(session);
    if (session.expires_at - REFRESH_MARGIN > Date.now()) return Promise.resolve(session);
    return refresh(session).then(function (next) { return next || session; }, function () { return session; });
  }

  /* ---------------- قراءة حالة الحساب ---------------- */

  /* بترجّع "banned" / "active" / null (يعني الفحص نفسه فشل) */
  function statusOf(res) {
    if (!res || !res.ok) return null;
    return res.text().then(function (text) {
      var value = text;
      try { value = JSON.parse(text); } catch (e) { value = text; }

      var state = "";
      if (typeof value === "string") {
        state = value;
      } else if (value && typeof value === "object") {
        state = value.status || value.state || value.my_account_status || value.result || "";
      }
      state = String(state).trim().toLowerCase();

      if (!state) {
        /* شكل قديم أو غير معروف: بنقبل أي رد فيه كلمة الحظر */
        var raw = String(text).toLowerCase();
        if (raw.indexOf("banned") !== -1 || raw.indexOf("blocked") !== -1 || raw.indexOf("suspended") !== -1) return "banned";
        return "active";
      }
      if (state === "banned" || state === "blocked" || state === "suspended") return "banned";
      if (state.indexOf("banned") !== -1 || state.indexOf("suspended") !== -1) return "banned";
      return "active";
    }, function () { return null; });
  }

  /* بترجّع "banned" / "active" / "signedout" / null (فشل مؤقت) */
  function check(session) {
    if (!session || !session.access_token) return Promise.resolve("signedout");
    return call("/rest/v1/rpc/my_account_status", session.access_token, {}).then(function (res) {
      if (res.status !== 401) return statusOf(res);

      /* التوكن اترفض: يا إما تاب تاني جدّده (نستخدم الجديد فورًا)،
         يا إما فعلاً محتاج تجديد */
      var stored = readSession();
      if (stored && stored.access_token && stored.access_token !== session.access_token) {
        return call("/rest/v1/rpc/my_account_status", stored.access_token, {})
          .then(statusOf, function () { return null; });
      }
      return refresh(session).then(function (next) {
        if (!next) {
          /* ممكن تاب تاني جدّد في اللحظة دي: قبل ما نقول الجلسة خلصت */
          var after = readSession();
          if (usable(after)) {
            return call("/rest/v1/rpc/my_account_status", after.access_token, {})
              .then(statusOf, function () { return null; });
          }
          return "signedout";
        }
        return call("/rest/v1/rpc/my_account_status", next.access_token, {})
          .then(statusOf, function () { return null; });
      }, function () { return null; });
    }, function () { return null; });
  }

  function checkWithRetry(session) {
    var attempt = 0;
    function once() {
      return check(session).then(function (state) {
        if (state) return state;
        if (attempt >= RETRY_DELAYS.length) return "error";
        return wait(RETRY_DELAYS[attempt++]).then(once);
      }, function () {
        if (attempt >= RETRY_DELAYS.length) return "error";
        return wait(RETRY_DELAYS[attempt++]).then(once);
      });
    }
    return once();
  }

  /* ---------------- التحويل ---------------- */

  function goAuth() {
    var sent = false;
    var go = function () {
      if (sent) return;
      sent = true;
      try {
        var here = location.pathname.split("/").pop() || "index.html";
        here += location.search || "";
        here += location.hash || "";
        if (here.indexOf("auth.html") === -1) {
          sessionStorage.setItem(RETURN_KEY, here);
          /* عنوان الصفحة ووصفها بيفضلوا في التاب على صفحة الحساب */
          var t = document.title || "";
          if (t) sessionStorage.setItem(TITLE_KEY, t); else sessionStorage.removeItem(TITLE_KEY);
          var d = document.querySelector('meta[name="description"]');
          var dv = (d && (d.getAttribute("content") || "")) || "";
          if (dv) sessionStorage.setItem(DESC_KEY, dv); else sessionStorage.removeItem(DESC_KEY);
        }
      } catch (e) {}
      location.replace("auth.html");
    };
    /* لازم نستنى الصفحة تتقرا الأول عشان نعرف عنوانها ووصفها (الصفحة مخفية في الوقت ده) */
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", go, { once: true });
      setTimeout(go, 500);
    } else {
      go();
    }
  }

  /* ---------------- شاشات الحارس ---------------- */

  var SCREEN_CSS = [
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
    ".mzk-ban-out:hover{background:#f0d489}",
    ".mzk-ban-retry{font-family:inherit;font-size:14px;font-weight:700;color:#e9c46a;background:transparent;",
    "border:1px solid rgba(233,196,106,.45);border-radius:12px;padding:12px 26px;cursor:pointer;margin-inline-end:10px}",
    ".mzk-ban-retry:hover{background:rgba(233,196,106,.10)}",
    ".mzk-spin{width:34px;height:34px;margin:0 auto;border-radius:50%;border:3px solid rgba(233,196,106,.22);",
    "border-top-color:#e9c46a;animation:mzk-spin .9s linear infinite}",
    "@keyframes mzk-spin{to{transform:rotate(360deg)}}"
  ].join("");

  var BAN_ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e9c46a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="2.5"></rect><path d="M8 10V7.5a4 4 0 0 1 8 0V10"></path><path d="M12 14.5v2.2"></path></svg>';

  var NET_ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e9c46a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h.01"></path><path d="M8.5 16.5a5 5 0 0 1 7 0"></path><path d="M5 13a10 10 0 0 1 14 0"></path><path d="M2 9.5a15 15 0 0 1 20 0"></path></svg>';

  function clearScreen() {
    var old = document.getElementById("mzk-guard-screen");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var style = document.getElementById("mzk-ban-style");
    if (style && style.parentNode) style.parentNode.removeChild(style);
    try {
      root.className = String(root.className || "").replace(/\bmzk-ban-on\b/g, "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
    } catch (e) {}
  }

  function paintScreen(html) {
    var paint = function () {
      try {
        clearScreen();
        var style = document.createElement("style");
        style.id = "mzk-ban-style";
        style.textContent = SCREEN_CSS;
        (document.head || root).appendChild(style);
        root.className = (root.className ? root.className + " " : "") + "mzk-ban-on";

        var wrap = document.createElement("div");
        wrap.className = "mzk-ban-wrap";
        wrap.id = "mzk-guard-screen";
        wrap.setAttribute("role", "alertdialog");
        wrap.innerHTML = '<div class="mzk-ban-card">' + html + "</div>";
        root.appendChild(wrap);
        reveal();
        return wrap;
      } catch (e) { reveal(); return null; }
    };
    if (document.body) return paint();
    return null;
  }

  function waitingScreen() {
    paintScreen(
      '<div class="mzk-spin" aria-hidden="true"></div>' +
      "<h1 style=\"margin-top:18px\">بنتأكد من حسابك…</h1>" +
      "<p>استنى لحظة، مبنفتحش الصفحة غير بعد ما نتأكد إن حسابك شغّال.</p>"
    );
  }

  /* ---------------- شاشة الحساب جوه نفس الصفحة (مفيش تحويل) ---------------- */

  var GATE_CSS = [
    "html.mzk-ban-on,html.mzk-ban-on body{background:#080b11!important;overflow:hidden!important}",
    "html.mzk-ban-on body{visibility:hidden!important}",
    ".mzk-gate-wrap{position:fixed;inset:0;z-index:2147483647;background:#080b11;visibility:visible!important}",
    ".mzk-gate-frame{display:block;width:100%;height:100%;border:0;background:#080b11;visibility:visible!important}"
  ].join("");

  function gateScreen() {
    var paint = function () {
      try {
        if (document.getElementById("mzk-gate-screen")) { reveal(); return null; }
        clearScreen();
        var style = document.createElement("style");
        style.id = "mzk-ban-style";
        style.textContent = GATE_CSS;
        (document.head || root).appendChild(style);
        root.className = (root.className ? root.className + " " : "") + "mzk-ban-on";

        var wrap = document.createElement("div");
        wrap.className = "mzk-gate-wrap";
        wrap.id = "mzk-gate-screen";

        var frame = document.createElement("iframe");
        frame.className = "mzk-gate-frame";
        frame.setAttribute("title", "تسجيل الدخول — مذكرة");
        frame.setAttribute("allow", "clipboard-write");
        frame.onerror = function () { goAuth(); };
        frame.src = "auth.html?embed=1";
        wrap.appendChild(frame);
        root.appendChild(wrap);
        reveal();
        return wrap;
      } catch (e) { goAuth(); return null; }
    };
    if (document.body) return paint();
    document.addEventListener("DOMContentLoaded", paint, { once: true });
    return null;
  }

  function bannedScreen() {
    var wrap = paintScreen(
      '<div class="mzk-ban-ico">' + BAN_ICON + "</div>" +
      "<h1>حسابك موقوف</h1>" +
      "<p>حسابك موقوف على مذكرة، فمش هتقدر تفتح أي صفحة في الموقع. كلّم إدارة الموقع لو محتاج تعرف السبب.</p>" +
      '<button type="button" class="mzk-ban-out" id="mzk-ban-out">تسجيل الخروج</button>'
    );
    if (!wrap) return;
    var out = wrap.querySelector("#mzk-ban-out");
    if (out) {
      out.addEventListener("click", function () {
        out.disabled = true;
        clearSession();
        try { sessionStorage.removeItem(RETURN_KEY); } catch (e) {}
        gateScreen();
      });
    }
  }

  function cantVerifyScreen() {
    var wrap = paintScreen(
      '<div class="mzk-ban-ico">' + NET_ICON + "</div>" +
      "<h1>مش قادرين نتأكد من حسابك</h1>" +
      "<p>النت عندك واقع أو السيرفر مش بيرد دلوقتي. جرّب تاني، ولو المشكلة كملت كلّم إدارة الموقع.</p>" +
      '<button type="button" class="mzk-ban-retry" id="mzk-retry">جرّب تاني</button>' +
      '<button type="button" class="mzk-ban-out" id="mzk-cant-out">تسجيل الخروج</button>'
    );
    if (!wrap) return;
    var retry = wrap.querySelector("#mzk-retry");
    if (retry) {
      retry.addEventListener("click", function () {
        retry.disabled = true;
        retry.textContent = "بنحاول…";
        clearScreen();
        run();
      });
    }
    var out = wrap.querySelector("#mzk-cant-out");
    if (out) {
      out.addEventListener("click", function () {
        out.disabled = true;
        clearSession();
        try { sessionStorage.removeItem(RETURN_KEY); } catch (e) {}
        gateScreen();
      });
    }
  }

  /* ---------------- التشغيل والمتابعة ---------------- */

  var checking = false;
  var lastCheck = 0;
  var watchStarted = false;

  function revealPage() {
    clearScreen();
    reveal();
  }

  function onResult(state, session) {
    if (state === "banned") { bannedScreen(); return; }
    if (state === "signedout") { clearSession(); gateScreen(); return; }
    if (state === "error") { cantVerifyScreen(); return; }
    revealPage();
    lastCheck = Date.now();
    startWatch(session);
  }

  function run() {
    if (checking) return;
    var session = readSession();
    if (!session) { gateScreen(); return; }
    waitingScreen();
    checking = true;
    ensureFresh(session).then(function (ready) {
      return checkWithRetry(ready || session).then(function (state) {
        checking = false;
        onResult(state, ready || session);
      });
    }).catch(function () {
      checking = false;
      cantVerifyScreen();
    });
  }

  /* فحص هادي بعد ما الصفحة تكون فتحت: مش بيقفل الصفحة لو الشبكة وقعت */
  function silentCheck() {
    if (checking) return;
    var session = readSession();
    if (!session) { clearSession(); gateScreen(); return; }
    checking = true;
    lastCheck = Date.now();
    check(session).then(function (state) {
      checking = false;
      if (state === "banned") { bannedScreen(); return; }
      if (state === "signedout") { clearSession(); gateScreen(); return; }
    }, function () { checking = false; });
  }

  function onVisible() {
    try { if (document.visibilityState === "hidden") return; } catch (e) {}
    if (Date.now() - lastCheck < VISIBLE_MIN_GAP) return;
    silentCheck();
  }

  function startWatch(session) {
    if (watchStarted) return;
    watchStarted = true;
    setInterval(function () {
      try { if (document.visibilityState === "hidden") return; } catch (e) {}
      if (Date.now() - lastCheck < CHECK_EVERY - 5000) return;
      silentCheck();
    }, TICK);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("focus", onVisible);
  }

  /* صفحة الحساب جوّه الصفحة بتقولنا إن الطالب دخل → نعيد تحميل الصفحة */
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin) return;
    var d = e.data;
    if (!d || typeof d !== "object" || d.type !== "mzk:authed") return;
    try { clearScreen(); } catch (err) {}
    location.reload();
  });

  run();
})();
