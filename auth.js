/* ==========================================================
   نظام الحساب — مذكرة
   تسجيل دخول / إنشاء حساب / نسيت كلمة السر عن طريق Supabase Auth
   المفتاح اللي هنا هو المفتاح العام (publishable) بس، ومفيش أي
   مفتاح سري في الملف ده. الحماية الحقيقية في RLS على Supabase.
   ========================================================== */
(function () {
  "use strict";

  if (window.MzkAuth) return;

  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var STORE = "mzk.auth.v1";
  var RETURN_KEY = "mzk.returnTo";

  /* ---------------- التخزين ---------------- */

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }

  function writeSession(data) {
    if (!data || !data.access_token) return null;
    var user = data.user || (data.id ? data : {}) || {};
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
    notify();
    return s;
  }

  function clearSession() {
    try { localStorage.removeItem(STORE); } catch (e) {}
    notify();
  }

  function notify() {
    try { window.dispatchEvent(new CustomEvent("mzk:auth")); } catch (e) {}
  }

  /* ---------------- الاتصال بـ Supabase ---------------- */

  function api(path, options) {
    options = options || {};
    var headers = { "apikey": SUPABASE_KEY, "Content-Type": "application/json" };
    if (options.token) headers.Authorization = "Bearer " + options.token;
    if (options.prefer) headers.Prefer = options.prefer;
    if (options.headers) for (var h in options.headers) headers[h] = options.headers[h];

    var init = { method: options.method || "POST", headers: headers };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);

    return fetch(SUPABASE_URL + path, init).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
        if (!res.ok) {
          var err = new Error(
            (data && (data.msg || data.error_description || data.message || data.error)) || ("HTTP " + res.status)
          );
          err.status = res.status;
          err.code = (data && (data.error_code || data.error || data.msg || data.message)) || "";
          err.data = data;
          throw err;
        }
        return data;
      });
    }, function () {
      var err = new Error("network");
      err.status = 0;
      throw err;
    });
  }

  /* ---------------- الجلسة ---------------- */

  /* ---------------- تجديد الجلسة ---------------- */

  /* Supabase بيلغي الـ refresh token القديم مع كل تجديد، فلو أكتر من تاب
     (أو الحارس guard.js) جدّدوا في نفس اللحظة، واحد بياخد "Already Used"
     والطالب بيتطرد. الحل: قفل واحد في localStorage + قراءة الجلسة تاني
     قبل ما نقرر إن الجلسة ماتت. */

  var REFRESH_LOCK = "mzk.refresh.lock";
  var LOCK_TTL = 12000;
  var REFRESH_MARGIN = 5 * 60 * 1000; /* بنجدّد قبل الانتهاء بـ٥ دقايق */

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

  function usableSession(s) {
    return !!(s && s.access_token && (!s.expires_at || s.expires_at > Date.now()));
  }

  function refreshShared(s, depth) {
    depth = depth || 0;
    var mine = acquireLock();
    if (!mine) {
      if (depth >= 8) return Promise.reject(new Error("refresh busy"));
      return new Promise(function (r) { setTimeout(r, 350); }).then(function () {
        var stored = readSession();
        if (usableSession(stored) && stored.access_token !== s.access_token) return stored;
        return refreshShared(s, depth + 1);
      });
    }
    var raced = readSession();
    if (usableSession(raced) && raced.access_token !== s.access_token) {
      releaseLock(mine);
      return Promise.resolve(raced);
    }
    return api("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: s.refresh_token } })
      .then(function (data) { releaseLock(mine); return writeSession(data); },
            function (err) {
              releaseLock(mine);
              var after = readSession();
              if (after && after.refresh_token && after.refresh_token !== s.refresh_token) return after;
              throw err;
            });
  }

  /* لو التوكن قرّب يخلص، بنجدده */
  function fresh() {
    var s = readSession();
    if (!s) return Promise.resolve(null);
    if (!s.expires_at || s.expires_at - REFRESH_MARGIN > Date.now()) return Promise.resolve(s);
    if (!s.refresh_token) { clearSession(); return Promise.resolve(null); }

    return refreshShared(s).then(function (next) { return next || s; }, function () {
      /* فشل التجديد: لو تاب تاني جدّد في نفس الوقت، نستخدم اللي كتبه.
         ممنوع نمسح جلسة حد تاني جدّدها. */
      var after = readSession();
      if (after && after.refresh_token && after.refresh_token !== s.refresh_token) return after;
      if (usableSession(after)) return after;
      clearSession();
      return null;
    });
  }

  function currentUser(s) {
    if (!s || !s.access_token) return Promise.resolve(null);
    return api("/auth/v1/user", { method: "GET", token: s.access_token })
      .then(function (user) {
        if (!user || !user.id) return null;
        var stored = readSession();
        if (stored) {
          stored.user = {
            id: user.id,
            email: user.email || stored.user.email,
            full_name: (user.user_metadata && user.user_metadata.full_name) || stored.user.full_name || ""
          };
          try { localStorage.setItem(STORE, JSON.stringify(stored)); } catch (e) {}
          notify();
        }
        return user;
      })
      .catch(function () { return null; });
  }

  /* ---------------- حالة الحساب (نشط / محظور) ---------------- */

  function checkStatus(session) {
    if (!session || !session.access_token) return Promise.resolve(null);
    return api("/rest/v1/rpc/my_account_status", { method: "POST", token: session.access_token, body: {} })
      .then(function (value) {
        if (value === null || value === undefined) return null;
        return String(value).replace(/^"|"$/g, "");
      })
      .catch(function () { return null; }); // لو الفحص نفسه فشل، منقفلش الحساب على الطالب
  }

  function bannedNotice() {
    if (document.getElementById("mzk-banned-notice")) return;
    var box = document.createElement("div");
    box.id = "mzk-banned-notice";
    box.setAttribute("role", "alert");
    box.style.cssText = [
      "position:fixed", "z-index:100000", "left:50%", "transform:translateX(-50%)",
      "bottom:16px", "width:min(520px,92%)", "box-sizing:border-box",
      "background:#2a1416", "color:#ffd9d9", "border:1px solid #ff808066",
      "border-radius:14px", "padding:13px 44px 13px 16px", "font-family:inherit",
      "font-size:13.5px", "line-height:1.8", "box-shadow:0 18px 45px rgba(0,0,0,.45)",
      "text-align:right"
    ].join(";");
    box.textContent = "حسابك موقوف على مذكرة، فمش هتقدر تستخدمه. كلّم إدارة الموقع لو محتاج تعرف السبب.";

    var close = document.createElement("button");
    close.type = "button";
    close.textContent = "✕";
    close.setAttribute("aria-label", "إغلاق");
    close.style.cssText = [
      "position:absolute", "left:8px", "top:8px", "border:0", "background:transparent",
      "color:#ffd9d9", "font-size:15px", "cursor:pointer", "padding:6px", "line-height:1"
    ].join(";");
    close.addEventListener("click", function () { box.remove(); });

    box.appendChild(close);
    (document.body || document.documentElement).appendChild(box);
  }

  // فحص خفيف: مرة كل ٥ دقايق في نفس المتصفح
  function guard() {
    // لو حارس الصفحات (guard.js) شغّال، هو اللي بيتعامل مع المحظور على كل الصفحات
    if (document.querySelector('script[src*="guard.js"]')) return;
    var session = readSession();
    if (!session) return;
    var last = 0;
    try { last = Number(localStorage.getItem("mzk.statusAt") || 0); } catch (e) {}
    if (last && Date.now() - last < 5 * 60 * 1000) return;
    checkStatus(session).then(function (status) {
      try { localStorage.setItem("mzk.statusAt", String(Date.now())); } catch (e) {}
      if (status === "banned") {
        clearSession();
        bannedNotice();
      }
    });
  }

  /* ---------------- استعادة كلمة السر من اللينك ---------------- */

  function takeRecoveryTokens() {
    var hash = location.hash || "";
    if (!hash || hash.length < 2) return null;
    var params = new URLSearchParams(hash.replace(/^#/, ""));
    var access = params.get("access_token");
    var refresh = params.get("refresh_token");
    var type = params.get("type");
    var error = params.get("error_description") || params.get("error");

    if (!access && !error) return null;

    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}

    if (error) return { error: error };
    if (access) {
      try {
        localStorage.setItem(STORE, JSON.stringify({
          access_token: access,
          refresh_token: refresh || "",
          expires_at: Date.now() + (60 * 60 * 1000) - 60000,
          user: { id: "", email: "", full_name: "" }
        }));
      } catch (e) {}
      return { recovery: type === "recovery" || !type };
    }
    return null;
  }

  /* ---------------- شريط الهيدر ---------------- */

  var NAV_CSS = [
    ".auth-nav{display:inline-flex;align-items:center;gap:7px;flex-wrap:nowrap;flex:0 0 auto}",
    ".auth-nav-link,.auth-nav-out{",
    "flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;font-family:inherit;font-size:13px;font-weight:700;line-height:1.2;",
    "padding:8px 12px;border-radius:11px;border:1px solid rgba(233,196,106,.35);",
    "background:rgba(233,196,106,.08);color:#e9c46a;text-decoration:none;white-space:nowrap;cursor:pointer;transition:.18s",
    "}",
    ".auth-nav-link:hover,.auth-nav-out:hover{background:rgba(233,196,106,.18)}",
    ".auth-nav-out{background:transparent;color:#aeb9c9;border-color:rgba(174,185,201,.28)}",
    ".auth-nav-out:hover{color:#e9c46a;border-color:rgba(233,196,106,.45)}",
    ".auth-nav-name{white-space:nowrap}",
    ".auth-nav-alt{display:none}",
    "body.light-mode .auth-nav-link{color:#8a6410;border-color:rgba(138,100,16,.35);background:rgba(138,100,16,.07)}",
    "body.light-mode .auth-nav-link:hover{background:rgba(138,100,16,.14)}",
    "body.light-mode .auth-nav-out{color:#586579;border-color:rgba(88,101,121,.28)}",
    "@media(max-width:480px){",
    ".auth-nav{gap:5px}",
    ".auth-nav-link,.auth-nav-out{font-size:11px;padding:6px 8px;border-radius:9px}",
    ".auth-nav-name{display:none}",
    ".auth-nav-alt{display:inline}",
    "}"
  ].join("");

  function addNavStyle() {
    if (document.getElementById("mzk-auth-nav-style")) return;
    var style = document.createElement("style");
    style.id = "mzk-auth-nav-style";
    style.textContent = NAV_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  // مكان الزرار جوه الهيدر: أول حاوية مناسبة موجودة
  function navHost() {
    var header = document.querySelector("header");
    if (!header) return null;
    var selectors = [".nav-tools", ".top-actions", ".header-actions", "nav"];
    for (var i = 0; i < selectors.length; i++) {
      var found = header.querySelector(selectors[i]);
      if (found) return found;
    }
    return null; // هيدر من غير شريط تنقل (زي هيدر الدرس الكبير) — منحطش حاجة
  }

  function buildNav() {
    var host = navHost();
    if (!host) return;

    addNavStyle();

    var box = host.querySelector(".auth-nav");
    if (!box) {
      box = document.createElement("span");
      box.className = "auth-nav";
      host.appendChild(box);
    }

    var session = readSession();
    box.textContent = "";

    if (session) {
      var who = document.createElement("a");
      who.className = "auth-nav-link";
      who.href = "account.html";
      who.title = "حسابي";
      var name = (session.user && session.user.full_name) || "";
      if (name.length > 14) name = name.slice(0, 14) + "…";
      var label = document.createElement("span");
      label.className = "auth-nav-name";
      label.textContent = name || "حسابي";
      var alt = document.createElement("span");
      alt.className = "auth-nav-alt";
      alt.textContent = "حسابي";
      who.appendChild(label);
      who.appendChild(alt);

      var out = document.createElement("button");
      out.type = "button";
      out.className = "auth-nav-out";
      out.textContent = "خروج";
      out.addEventListener("click", function () {
        out.disabled = true;
        signOut().then(function () { buildNav(); });
      });

      box.appendChild(who);
      box.appendChild(out);
    } else {
      var link = document.createElement("a");
      link.className = "auth-nav-link";
      link.href = "auth.html";
      link.textContent = "دخول";
      link.addEventListener("click", function () {
        try {
          var here = location.pathname.split("/").pop() + location.search;
          if (here && here.indexOf("auth.html") === -1) sessionStorage.setItem(RETURN_KEY, here);
        } catch (e) {}
      });
      box.appendChild(link);
    }
  }

  /* ---------------- الواجهة العامة ---------------- */

  function signOut() {
    var s = readSession();
    var done = function () { clearSession(); };
    if (!s || !s.access_token) { done(); return Promise.resolve(); }
    return api("/auth/v1/logout", { token: s.access_token }).then(done, done);
  }

  window.MzkAuth = {
    url: SUPABASE_URL,
    session: readSession,
    signIn: function (email, password) {
      return api("/auth/v1/token?grant_type=password", { body: { email: email, password: password } })
        .then(function (data) {
          var session = writeSession(data);
          return checkStatus(session).then(function (status) {
            if (status === "banned") {
              clearSession();
              var err = new Error("banned");
              err.banned = true;
              throw err;
            }
            try { localStorage.setItem("mzk.statusAt", String(Date.now())); } catch (e) {}
            return session;
          });
        });
    },
    signUp: function (email, password, fullName) {
      var body = { email: email, password: password };
      if (fullName) body.data = { full_name: fullName };
      return api("/auth/v1/signup", { body: body }).then(function (data) {
        if (data && data.access_token) return { session: writeSession(data) };
        return { session: null };
      });
    },
    recover: function (email) {
      var dir = location.origin + location.pathname.replace(/[^\/]*$/, "");
      return api("/auth/v1/recover", { body: { email: email, redirect_to: dir + "auth.html" } });
    },
    updatePassword: function (password) {
      return fresh().then(function (s) {
        if (!s) throw new Error("no session");
        return api("/auth/v1/user", { method: "PUT", token: s.access_token, body: { password: password } });
      });
    },
    // ---------- بيانات الحساب (جدول profiles) ----------
    profile: {
      get: function () {
        return fresh().then(function (s) {
          if (!s) throw new Error("no session");
          return currentUser(s).then(function (user) {
            if (!user) throw new Error("no session");
            return api("/rest/v1/profiles?select=*&id=eq." + encodeURIComponent(user.id), {
              method: "GET", token: s.access_token
            }).then(function (rows) {
              return { user: user, profile: (rows && rows[0]) || null };
            });
          });
        });
      },
      save: function (fields) {
        return fresh().then(function (s) {
          if (!s) throw new Error("no session");
          return currentUser(s).then(function (user) {
            if (!user) throw new Error("no session");
            var data = {};
            ["phone", "governorate", "school", "track"].forEach(function (key) {
              if (fields && fields[key] !== undefined) data[key] = fields[key];
            });

            // الدالة على السيرفر: بتعمل صف البروفايل لو مش موجود، وبتحدّث الحقول المبعوتة بس
            return api("/rest/v1/rpc/save_my_profile", {
              method: "POST", token: s.access_token, body: { p_data: data }
            }).then(function (row) {
              if (row && row.id) return row;
              throw new Error("no profile row");
            }, function (err) {
              // لو الدالة لسه مش موجودة على القاعدة، نرجع للطريقة القديمة عشان الموقع مايقفش
              var text = String((err && (err.message || err.code)) || "");
              if (!/could not find the function|schema cache|PGRST202/i.test(text)) throw err;
              return api("/rest/v1/profiles?id=eq." + encodeURIComponent(user.id), {
                method: "PATCH", token: s.access_token, body: data, prefer: "return=representation"
              }).then(function (rows) {
                // مفيش صف في profiles؟ يبقى الحفظ ماحصلش، منقولش للطالب "تم"
                if (!rows || !rows.length) throw new Error("no profile row");
                return rows[0];
              });
            });
          });
        });
      },
      changeEmail: function (email) {
        return fresh().then(function (s) {
          if (!s) throw new Error("no session");
          return api("/auth/v1/user", { method: "PUT", token: s.access_token, body: { email: email } });
        });
      }
    },
    signOut: signOut,
    refresh: function () { return fresh(); },
    status: function () {
      return fresh().then(function (s) {
        if (!s) return null;
        return checkStatus(s);
      });
    },
    // بترجع {recovery:true} لو اللينك كان لينك استعادة، أو {error} لو اللينك باظ
    ready: function () {
      var fromLink = takeRecoveryTokens();
      return fresh().then(function (s) {
        if (fromLink && fromLink.error) return { error: fromLink.error };
        if (!s) return fromLink || null;
        return currentUser(s).then(function () {
          if (fromLink && fromLink.recovery) return { recovery: true };
          return null;
        });
      });
    }
  };

  window.__MZK_AUTH_LOADED = true;

  /* ---------------- التشغيل ---------------- */

  function start() {
    buildNav();
    guard();
    window.addEventListener("mzk:auth", buildNav);
    window.addEventListener("storage", function (e) {
      if (e.key === STORE) buildNav();
    });
    // لو الحساب اتغير من تاب تاني
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) buildNav();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
