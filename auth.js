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

  /* آخر حساب اتفتح على المتصفح ده. لو حساب تاني دخل بعده، بنمسح
     بيانات الجهاز اللي بتخص الحساب القديم قبل ما الجديد يبدأ،
     عشان مفيش حساب يورث حاجة من اللي قبله. */
  var LAST_UID = "mzk.lastUid.v1";
  var DEVICE_DATA_KEYS = [
    "study.done", "study.last", "bio.favs", "examBest_v1",
    "quran-reader-v1", "summaryLesson"
  ];

  function wipeDeviceData() {
    try {
      for (var i = 0; i < DEVICE_DATA_KEYS.length; i++) {
        localStorage.removeItem(DEVICE_DATA_KEYS[i]);
      }
      var kill = [], n = localStorage.length;
      for (var j = 0; j < n; j++) {
        var k = localStorage.key(j);
        if (k && k.indexOf("qm_done_") === 0) kill.push(k);
      }
      for (var m = 0; m < kill.length; m++) localStorage.removeItem(kill[m]);
      /* صور الحسابات على الجهاز بتتشال كلها مع تبديل الحساب */
      clearAvatars();
    } catch (e) {}
  }

  function lastUid() {
    try { return localStorage.getItem(LAST_UID) || ""; } catch (e) { return ""; }
  }

  function setLastUid(uid) {
    if (!uid) return;
    try { localStorage.setItem(LAST_UID, uid); } catch (e) {}
  }

  /* ---------------- التخزين ---------------- */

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

  /* الجلسة بتتحفظ في localStorage لو «تذكرني» مفعّل (بتفضل بعد قفل
     المتصفح)، وفي sessionStorage لو مش مفعّل (بتخلص بقفل المتصفح).
     من غير علم بالاختيار (تجديد توكن مثلاً) بنسيب الجلسة مكانها. */
  function storeFor(remember) {
    if (remember === false) return sessionStorage;
    if (remember === true) return localStorage;
    try {
      if (sessionStorage.getItem(STORE) && !localStorage.getItem(STORE)) return sessionStorage;
    } catch (e) {}
    return localStorage;
  }

  function writeSession(data, remember) {
    if (!data || !data.access_token) return null;
    var user = data.user || (data.id ? data : {}) || {};
    var uid = user.id || "";
    var before = lastUid();
    /* حساب مختلف عن اللي كان على الجهاز: بياناته القديمة بتتمسح الأول */
    if (uid && before && before !== uid) wipeDeviceData();
    setLastUid(uid);
    pruneAvatars(uid);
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
      var store = storeFor(remember);
      store.setItem(STORE, JSON.stringify(s));
      /* نسخة واحدة بس: لو الجلسة اتحفظت في مكان، التاني بيتشال */
      if (store === sessionStorage) localStorage.removeItem(STORE);
      else sessionStorage.removeItem(STORE);
    } catch (e) {}
    notify();
    return s;
  }

  function clearSession() {
    try { localStorage.removeItem(STORE); } catch (e) {}
    try { sessionStorage.removeItem(STORE); } catch (e) {}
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
        try { sessionStorage.removeItem(STORE); } catch (e2) {}
      } catch (e) {}
      return { recovery: type === "recovery" || !type };
    }
    return null;
  }

  /* ---------------- الشريط العلوي والقائمة (☰) ----------------
     الشريط فيه اللوجو وزر القائمة بس. روابط التنقل الموجودة في
     الصفحة وحسابي بيتحطوا جوه القائمة. مفيش أي زرار خروج في الشريط. */

  var MENU_CSS = [
    ".mzk-menu-btn{display:inline-flex;align-items:center;justify-content:center;",
    "width:42px;height:42px;padding:0;flex:0 0 auto;border-radius:12px;",
    "border:1px solid rgba(233,196,106,.35);background:rgba(233,196,106,.08);",
    "color:#e9c46a;font-family:inherit;font-size:19px;line-height:1;cursor:pointer;transition:.18s}",
    ".mzk-menu-btn:hover{background:rgba(233,196,106,.18)}",
    ".mzk-menu-btn[aria-expanded=true]{background:rgba(233,196,106,.22)}",
    "body.light-mode .mzk-menu-btn{color:#8a6410;border-color:rgba(138,100,16,.35);background:rgba(138,100,16,.07)}",
    "body.light-mode .mzk-menu-btn:hover{background:rgba(138,100,16,.14)}",
    ".mzk-menu-panel{position:fixed;z-index:99997;width:min(320px,92vw);max-height:72vh;overflow:auto;",
    "box-sizing:border-box;padding:8px;border-radius:16px;",
    "background:#111824;border:1px solid rgba(233,196,106,.28);box-shadow:0 22px 60px rgba(0,0,0,.5)}",
    ".mzk-menu-panel[hidden]{display:none}",
    ".mzk-menu-item{display:flex;align-items:center;gap:9px;padding:11px 13px;border-radius:11px;",
    "font-family:inherit;font-size:14.5px;font-weight:700;color:#f4f6fa;text-decoration:none;line-height:1.4}",
    ".mzk-menu-item:hover,.mzk-menu-item:focus-visible{background:rgba(233,196,106,.12);color:#e9c46a;outline:none}",
    ".mzk-menu-account{color:#e9c46a}",
    ".mzk-menu-sep{height:1px;margin:6px 8px;background:rgba(233,196,106,.18)}",
    ".mzk-menu-who{margin-inline-start:auto;font-size:11.5px;font-weight:600;color:#aeb9c9;max-width:110px;",
    "overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    "body.light-mode .mzk-menu-panel{background:#fff;border-color:rgba(167,123,32,.28);box-shadow:0 18px 45px rgba(35,45,65,.16)}",
    "body.light-mode .mzk-menu-item{color:#172033}",
    "body.light-mode .mzk-menu-item:hover,body.light-mode .mzk-menu-item:focus-visible{background:rgba(167,123,32,.10);color:#8a6410}",
    "body.light-mode .mzk-menu-account{color:#8a6410}",
    "@media(max-width:480px){.mzk-menu-btn{width:38px;height:38px;font-size:17px;border-radius:11px}}",
    ".mzk-nav-group{display:inline-flex;align-items:center;gap:8px;flex:0 0 auto}",
    ".mzk-avatar{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;flex:0 0 auto;",
    "border-radius:50%;overflow:hidden;border:1px solid rgba(233,196,106,.45);background:rgba(233,196,106,.12);",
    "color:#e9c46a;font-family:inherit;font-weight:800;font-size:16px;line-height:1;text-decoration:none}",
    ".mzk-avatar:hover{border-color:rgba(233,196,106,.8)}",
    ".mzk-avatar img{width:100%;height:100%;object-fit:cover;display:block}",
    "body.light-mode .mzk-avatar{border-color:rgba(167,123,32,.45);background:rgba(167,123,32,.10);color:#8a6410}",
    "@media(max-width:480px){.mzk-avatar{width:38px;height:38px;font-size:14px}}"
  ].join("");

  function addNavStyle() {
    if (document.getElementById("mzk-auth-nav-style")) return;
    var style = document.createElement("style");
    style.id = "mzk-auth-nav-style";
    style.textContent = MENU_CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  /* أول هيدر حقيقي في الصفحة (مش عنوان محتوى) */
  function headerHost() {
    var headers = document.querySelectorAll("header");
    for (var i = 0; i < headers.length; i++) {
      var h = headers[i];
      if (h.querySelector(".nav-tools, .top-actions, .header-actions, nav a, .brand")) return h;
    }
    return null;
  }

  function navContainer(header) {
    return header.querySelector(".nav-tools, .top-actions, .header-actions, nav");
  }

  /* روابط التنقل اللي كانت في الشريط — دي اللي بتتحول لعناصر القائمة */
  function collectLinks(header) {
    var out = [], seen = {};
    var nodes = header.querySelectorAll("nav a, .top-actions a, .header-actions a, .nav-tools a");
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      var href = a.getAttribute("href") || "";
      var text = (a.textContent || "").replace(/\s+/g, " ").trim();
      if (!href || !text) continue;
      var key = href + "|" + text;
      if (seen[key]) continue;
      seen[key] = 1;
      out.push({ href: href, text: text });
    }
    return out;
  }

  function panelEl() {
    var panel = document.getElementById("mzk-menu-panel");
    if (panel) return panel;
    panel = document.createElement("div");
    panel.id = "mzk-menu-panel";
    panel.className = "mzk-menu-panel";
    panel.hidden = true;
    (document.body || document.documentElement).appendChild(panel);
    return panel;
  }

  function menuItem(href, text, extra) {
    var a = document.createElement("a");
    a.className = "mzk-menu-item" + (extra ? " " + extra : "");
    a.href = href;
    a.textContent = text;
    return a;
  }

  function fillPanel(panel, header) {
    panel.textContent = "";

    var session = readSession();
    var account = menuItem(session ? "account.html?v=3" : "auth.html", session ? "حسابي" : "دخول", "mzk-menu-account");
    var name = (session && session.user && session.user.full_name) || "";
    if (name) {
      var who = document.createElement("span");
      who.className = "mzk-menu-who";
      who.setAttribute("data-no-i18n", "");
      who.textContent = name;
      account.appendChild(who);
    }
    panel.appendChild(account);

    var links = collectLinks(header);
    if (!links.length) {
      links = [{ href: "index.html", text: "الرئيسية" }, { href: "setting.html", text: "الإعدادات" }];
    }

    var sep = document.createElement("div");
    sep.className = "mzk-menu-sep";
    panel.appendChild(sep);

    for (var i = 0; i < links.length; i++) panel.appendChild(menuItem(links[i].href, links[i].text));
  }

  function closeMenu() {
    var panel = document.getElementById("mzk-menu-panel");
    if (panel) panel.hidden = true;
    var btn = document.querySelector(".mzk-menu-btn");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }

  function openMenu(btn, header) {
    var panel = panelEl();
    fillPanel(panel, header);
    var rect = header.getBoundingClientRect();
    panel.style.top = Math.max(8, Math.round(rect.bottom + 6)) + "px";
    var rtl = (document.documentElement.getAttribute("dir") || "rtl") !== "ltr";
    panel.style.left = rtl ? "12px" : "";
    panel.style.right = rtl ? "" : "12px";
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
  }

  /* ---------------- الصورة الشخصية (في الرئيسية بس) ----------------
     كل صورة مربوطة بـ user id بتاع صاحبها جوه مفتاح واحد،
     فحساب جديد أو حساب تاني على نفس المتصفح مايشوفش صورة غيره. */

  var AVATAR_STORE = "mzk.avatars.v2";
  var AVATAR_LEGACY = "mzk.avatar.v1"; /* مفتاح قديم على مستوى الجهاز — بيتشال */

  function avatarMap() {
    try {
      var m = JSON.parse(localStorage.getItem(AVATAR_STORE) || "{}");
      return (m && typeof m === "object") ? m : {};
    } catch (e) { return {}; }
  }

  function currentUid() {
    var s = readSession();
    return (s && s.user && s.user.id) || "";
  }

  function readAvatar(uid) {
    uid = uid || currentUid();
    if (!uid) return "";
    return avatarMap()[uid] || "";
  }

  function writeAvatar(url, uid) {
    uid = uid || currentUid();
    if (!uid) return;
    var m = avatarMap();
    if (url) m[uid] = url;
    else delete m[uid];
    try { localStorage.setItem(AVATAR_STORE, JSON.stringify(m)); } catch (e) {}
  }

  function dropLegacyAvatar() {
    try { localStorage.removeItem(AVATAR_LEGACY); } catch (e) {}
  }

  /* الجهاز ميفضلش فيه غير صورة الحساب اللي داخل دلوقتي */
  function pruneAvatars(uid) {
    uid = uid || currentUid();
    var m = avatarMap(), changed = false;
    for (var k in m) {
      if (!uid || k !== uid) { delete m[k]; changed = true; }
    }
    if (changed) { try { localStorage.setItem(AVATAR_STORE, JSON.stringify(m)); } catch (e) {} }
  }

  /* السيرفر هو الحقيقة: لو اللي متخزن على الجهاز مش هو اللي في بروفايل
     الحساب اللي داخل دلوقتي، بنصلّحه فورًا. كده أي صورة قديمة أو موروثة
     بتتشال أول ما الصفحة تفتح، حتى لو المتصفح كان محتفظ بنسخة قديمة. */
  function syncAvatarFromServer() {
    var s = readSession();
    var uid = (s && s.user && s.user.id) || "";
    if (!s || !uid || !window.MzkAuth || !window.MzkAuth.profile) return Promise.resolve();
    return window.MzkAuth.profile.get().then(function (data) {
      if (uid !== currentUid()) return;
      var url = (data && data.profile && data.profile.avatar_url) || "";
      if (url !== readAvatar(uid)) {
        writeAvatar(url, uid);
        paintAvatar();
      }
    }, function () {});
  }

  function clearAvatars() {
    dropLegacyAvatar();
    try { localStorage.removeItem(AVATAR_STORE); } catch (e) {}
  }

  function isHomePage() {
    var file = (location.pathname.split("/").pop() || "").toLowerCase();
    return file === "" || file === "index.html";
  }

  function avatarInitial(session) {
    var name = (session && session.user && session.user.full_name) || "";
    var mail = (session && session.user && session.user.email) || "";
    var src = String(name || mail || "").trim();
    return src ? src.charAt(0) : "؟";
  }

  function paintAvatar() {
    var link = document.querySelector(".mzk-avatar");
    if (!link) return;
    var session = readSession();
    var url = readAvatar();
    var name = (session && session.user && session.user.full_name) || "";

    link.textContent = "";
    if (url) {
      var img = document.createElement("img");
      img.alt = "";
      img.setAttribute("data-no-i18n", "");
      img.src = url;
      img.onerror = function () { writeAvatar(""); paintAvatar(); };
      link.appendChild(img);
    } else {
      var letter = document.createElement("span");
      letter.setAttribute("data-no-i18n", "");
      letter.textContent = avatarInitial(session);
      link.appendChild(letter);
    }
    link.title = name ? (name + " · حسابي") : "حسابي";
  }

  /* دايرة الحساب جنب ☰ في الرئيسية بس */
  function buildAvatar(header, btn) {
    if (!isHomePage()) return;
    var link = header.querySelector(".mzk-avatar");
    if (!link) {
      link = document.createElement("a");
      link.className = "mzk-avatar";
      link.href = "account.html?v=3";
      link.setAttribute("aria-label", "حسابي");
      var parent = (btn && btn.parentNode) || header;
      if (btn && btn.parentNode) parent.insertBefore(link, btn.nextSibling);
      else parent.appendChild(link);
    }
    paintAvatar();
    /* مش بس لو مفيش صورة محلية: بنطابق مع السيرفر كل مرة */
    syncAvatarFromServer();
  }

  /* الشريط: لوجو + ☰، والروابط القديمة بتتشال منه وتدخل القائمة */
  function buildMenu() {
    var header = headerHost();
    if (!header) return;
    addNavStyle();

    var container = navContainer(header);

    /* ☰ والصورة الشخصية في مجموعة واحدة على طرف الشريط */
    var group = header.querySelector(".mzk-nav-group");
    if (!group) {
      group = document.createElement("div");
      group.className = "mzk-nav-group";
      if (container && container.parentNode) container.parentNode.insertBefore(group, container.nextSibling);
      else header.appendChild(group);
    }

    var btn = group.querySelector(".mzk-menu-btn");

    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mzk-menu-btn";
      btn.textContent = "☰";
      btn.setAttribute("aria-label", "القائمة");
      btn.setAttribute("aria-haspopup", "true");
      btn.setAttribute("aria-expanded", "false");
      group.appendChild(btn);
    }

    var olds = header.querySelectorAll(".nav-tools, .top-actions, .header-actions, nav, .menu-btn, #menuBtn");
    for (var i = 0; i < olds.length; i++) {
      if (olds[i] === btn) continue;
      olds[i].style.display = "none";
    }

    buildAvatar(header, btn);

    if (!btn.getAttribute("data-mzk-ready")) {
      btn.setAttribute("data-mzk-ready", "1");
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var panel = document.getElementById("mzk-menu-panel");
        if (panel && !panel.hidden) closeMenu();
        else openMenu(btn, header);
      });
    }
  }

  document.addEventListener("click", function (e) {
    var panel = document.getElementById("mzk-menu-panel");
    if (!panel || panel.hidden) return;
    if (panel.contains(e.target)) {
      if (e.target.closest && e.target.closest("a")) closeMenu();
      return;
    }
    closeMenu();
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.key === "Esc") closeMenu();
  });

  window.addEventListener("scroll", function () { closeMenu(); }, { passive: true });
  window.addEventListener("resize", function () { closeMenu(); });

  /* ---------------- الواجهة العامة ---------------- */

  function signOut() {
    var s = readSession();
    /* الجلسة بتتمسح محليًا على طول (زي حارس الصفحات) عشان الخروج
       يحصل قبل أي تحويل، وبعدها بنبلّغ السيرفر يلغي التوكن */
    setLastUid(s && s.user && s.user.id);
    clearSession();
    /* مفيش أي أثر للحساب يفضل على الجهاز بعد الخروج */
    clearAvatars();
    try { localStorage.removeItem("mzk.guard.v1"); } catch (e) {}
    try { localStorage.removeItem("mzk.statusAt"); } catch (e) {}
    try { localStorage.removeItem("mzk.pendingPhone"); } catch (e) {}
    try { localStorage.removeItem("mzk.pendingTrack"); } catch (e) {}
    try { localStorage.removeItem(REFRESH_LOCK); } catch (e) {}
    if (!s || !s.access_token) return Promise.resolve();
    return api("/auth/v1/logout", { token: s.access_token }).then(function () {}, function () {});
  }

  window.MzkAuth = {
    url: SUPABASE_URL,
    session: readSession,
    signIn: function (email, password, remember) {
      return api("/auth/v1/token?grant_type=password", { body: { email: email, password: password } })
        .then(function (data) {
          var session = writeSession(data, remember);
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
    avatar: {
      get: readAvatar,
      set: function (url) { writeAvatar(url); paintAvatar(); },
      clear: function () { writeAvatar(""); paintAvatar(); }
    },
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
    /* مفتاح الصورة القديم كان على مستوى الجهاز (مش مربوط بحساب)
       وكان بينقل صورة حساب لحساب تاني — بيتشال ومش بيتقرا تاني. */
    dropLegacyAvatar();
    /* لو الجهاز كان فاتح حساب قبل التحديث ده، بنسجّل صاحبه عشان
       أي حساب تاني يدخل بعده يلاقي الجهاز فاضي. */
    if (!lastUid()) setLastUid(currentUid());
    pruneAvatars();
    buildMenu();
    guard();
    // أي تغيير في الحساب (دخول/خروج) بيقفل القائمة، ومحتواها بيتحدّث أول ما تفتح
    window.addEventListener("mzk:auth", closeMenu);
    window.addEventListener("storage", function (e) {
      if (e.key === STORE) closeMenu();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
