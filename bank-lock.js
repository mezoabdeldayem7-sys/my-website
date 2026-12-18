/* ==========================================================
 قفل بنوك الأسئلة — مذكرة
 بيتحمّل بعد guard.js في صفحات البنوك. بيتأكد إن الطالب فاتح
 البنك (بكود أو فتح يدوي)، ولو مش فاتح بيغطي الصفحة بصندوق
 إدخال الكود. المفتاح هنا هو المفتاح العام (publishable) بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var WA = "https://wa.me/201098714097";

  var scope = (location.pathname.split("/").pop() || "").replace(/\.html?$/i, "");
  if (!/question-bank$/.test(scope)) return;

  var root = document.documentElement;
  try { root.style.visibility = "hidden"; } catch (e) {}

  function reveal() { try { root.style.visibility = ""; } catch (e) {} }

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
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 8000);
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

  var CSS = [
    "html.mzk-lock-on,html.mzk-lock-on body{background:#080b11!important;overflow:hidden!important}",
    "html.mzk-lock-on body{visibility:hidden!important}",
    ".mzk-lock{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;",
    "padding:20px;background:#080b11;direction:rtl;visibility:visible!important;",
    "font-family:Cairo,Tajawal,system-ui,-apple-system,'Segoe UI',sans-serif}",
    ".mzk-lock-card{width:min(520px,100%);box-sizing:border-box;background:#111824;text-align:center;",
    "border:1px solid rgba(233,196,106,.22);border-radius:22px;padding:32px 24px 26px;box-shadow:0 26px 70px rgba(0,0,0,.55)}",
    ".mzk-lock-ico{width:64px;height:64px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;",
    "justify-content:center;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.30)}",
    ".mzk-lock-card h1{margin:0 0 8px;font-size:23px;color:#e9c46a;font-weight:800}",
    ".mzk-lock-card p{margin:0 0 18px;font-size:14px;line-height:1.9;color:#aeb9c9}",
    ".mzk-lock-in{display:flex;gap:8px;flex-wrap:wrap}",
    ".mzk-lock-in input{flex:1 1 190px;min-width:0;background:#0c1219;color:#f4f6fa;border:1px solid rgba(174,185,201,.28);",
    "border-radius:12px;padding:13px 14px;font-family:inherit;font-size:16px;letter-spacing:2px;text-align:center;outline:none}",
    ".mzk-lock-in input:focus{border-color:#e9c46a;box-shadow:0 0 0 3px rgba(233,196,106,.12)}",
    ".mzk-lock-btn{flex:0 0 auto;font-family:inherit;font-size:14px;font-weight:700;color:#1a1206;background:#e9c46a;",
    "border:0;border-radius:12px;padding:13px 24px;cursor:pointer}",
    ".mzk-lock-btn:hover{background:#f0d489}.mzk-lock-btn[disabled]{opacity:.6;cursor:progress}",
    ".mzk-lock-msg{margin-top:12px;font-size:13px;line-height:1.8;min-height:20px}",
    ".mzk-lock-wa{margin-top:16px;font-size:12.5px;color:#aeb9c9}",
    ".mzk-lock-wa a{color:#e9c46a;text-decoration:none;border-bottom:1px dashed rgba(233,196,106,.55)}"
  ].join("");

  var ICON = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#e9c46a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="10" rx="2.5"></rect><path d="M8 10V7.5a4 4 0 0 1 8 0V10"></path><circle cx="12" cy="15" r="1.2"></circle></svg>';

  function renderLock() {
    var paint = function () {
      var style = document.createElement("style");
      style.textContent = CSS;
      (document.head || root).appendChild(style);
      root.className = (root.className ? root.className + " " : "") + "mzk-lock-on";

      var wrap = document.createElement("div");
      wrap.className = "mzk-lock";
      wrap.innerHTML = '<div class="mzk-lock-card">' +
        '<div class="mzk-lock-ico">' + ICON + "</div>" +
        "<h1>افتح بنك الأسئلة</h1>" +
        "<p>اكتب الكود اللي وصلك بعد الدفع، والبنك هيفتح على حسابك لمدة سنة.</p>" +
        '<div class="mzk-lock-in"><input id="mzk-lock-code" type="text" inputmode="text" autocomplete="off" ' +
        'placeholder="اكتب الكود" maxlength="24" dir="ltr"></div>' +
        '<div style="margin-top:10px"><button class="mzk-lock-btn" id="mzk-lock-go" type="button">تأكيد الكود</button></div>' +
        '<div class="mzk-lock-msg" id="mzk-lock-msg"></div>' +
        '<div class="mzk-lock-wa">الكود بيوصلك بعد الدفع. للتواصل <a href="' + WA + '" target="_blank" rel="noopener">واتساب</a></div>' +
        "</div>";
      root.appendChild(wrap);

      var input = wrap.querySelector("#mzk-lock-code");
      var btn = wrap.querySelector("#mzk-lock-go");
      var msg = wrap.querySelector("#mzk-lock-msg");

      function say(text, ok) {
        msg.textContent = text || "";
        msg.style.color = ok ? "#7ee2b8" : "#ff9b9b";
      }

      function submit() {
        var code = (input.value || "").trim();
        if (!code) { say("اكتب الكود الأول."); return; }
        var s = readSession();
        if (!s) { location.href = "auth.html"; return; }
        btn.disabled = true;
        say("بنراجع الكود…", true);
        call("/rest/v1/rpc/redeem_access_code", s.access_token, { p_code: code }).then(function (res) {
          btn.disabled = false;
          if (!res) { say("مش قادر أوصل للسيرفر. جرّب تاني."); return; }
          if (res.status === 401) { location.href = "auth.html"; return; }
          var d = res.data || {};
          if (res.ok && d.ok) {
            say("تمام ✅ البنك اتفتح. بنحمّل الأسئلة…", true);
            setTimeout(function () { location.reload(); }, 600);
            return;
          }
          var err = d.error || "";
          if (err === "not_found") say("الكود مش صح. اتأكد من الحروف وجرّب تاني.");
          else if (err === "used") say("الكود ده مستخدم على حساب تاني.");
          else if (err === "revoked") say("الكود ده ملغي. كلّمنا على واتساب لو محتاج مساعدة.");
          else if (err === "code_expired") say("الكود ده انتهت صلاحيته.");
          else if (err === "banned") say("حسابك موقوف على مذكرة.");
          else say("مش قادر أفتح الكود دلوقتي. جرّب تاني.");
        });
      }

      btn.addEventListener("click", submit);
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
      setTimeout(function () { try { input.focus(); } catch (e) {} }, 80);
      reveal();
    };

    if (document.body) paint();
    else document.addEventListener("DOMContentLoaded", paint);
  }

  function run() {
    var s = readSession();
    if (!s) { reveal(); return; }   // الحارس بيتعامل مع اللي مش مسجل

    call("/rest/v1/rpc/my_access", s.access_token, { p_scope: scope }).then(function (res) {
      if (!res) { reveal(); return; }            // مشكلة شبكة؟ منقفلش الموقع على الطالب
      if (res.status === 401) { reveal(); return; }
      var d = res.data || {};
      if (d.paid === false || d.active === true) { reveal(); return; }
      renderLock();
    });
  }

  run();
})();
