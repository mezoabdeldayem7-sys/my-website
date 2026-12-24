/* ==========================================================
 بنك الرياضيات — الأسئلة بتيجي من قاعدة البيانات
 الصفحة نفسها مفيهاش ولا سؤال. الأسئلة بتتحمّل من bank_items
 عن طريق get_bank_items، وده بيشتغل للطالب اللي فتح البنك بس.
 المفتاح اللي هنا هو المفتاح العام (publishable) بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var SCOPE = "math-question-bank";

  function readSession() {
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || "null");
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }

  var fired = false;
  function ready() {
    if (fired) return;
    fired = true;
    try { window.dispatchEvent(new CustomEvent("mzk-math-ready")); } catch (e) {}
    try { document.dispatchEvent(new CustomEvent("mzk-math-ready")); } catch (e) {}
  }

  function notice(text) {
    var nav = document.getElementById("branchNav");
    if (!nav || !nav.parentNode) return;
    var p = document.createElement("p");
    p.setAttribute("dir", "rtl");
    p.style.cssText = "margin:18px 0;padding:14px 16px;border:1px solid #283243;" +
      "border-radius:12px;color:#aab4c3;font-size:14px;line-height:1.9";
    p.textContent = text;
    nav.parentNode.insertBefore(p, nav.nextSibling);
  }

  function loadScript(src, cb) {
    var s = document.createElement("script");
    s.src = src;
    s.onload = cb;
    s.onerror = cb;
    (document.head || document.documentElement).appendChild(s);
  }

  function paint(rows) {
    var official = [], azhar = [], htmlByBranch = {};
    rows.forEach(function (r) {
      if (!r || !r.html) return;
      var sec = String(r.section || "");
      if (sec.indexOf("static-") === 0) { var _b = sec.slice(7); htmlByBranch[_b] = (htmlByBranch[_b] || "") + r.html; return; }
      if (sec === "official" || sec === "azhar") {
        var q = null;
        try { q = JSON.parse(r.html); } catch (e) {}
        if (!q) return;
        (sec === "official" ? official : azhar).push(q);
      }
    });

    Object.keys(htmlByBranch).forEach(function (b) {
      var host = document.getElementById("branch-" + b);
      if (host) host.innerHTML = htmlByBranch[b];
    });
    if (official.length) window.MATH_OFFICIAL_2022 = { meta: {}, questions: official };
    if (azhar.length) window.MATH_AZHAR_2026 = { meta: {}, questions: azhar };

    function afterAzhar() { ready(); }
    function afterOfficial() {
      if (azhar.length) loadScript("math-azhar-render.js?v=4", afterAzhar);
      else afterAzhar();
    }
    if (official.length) loadScript("math-official-render.js?v=4", afterOfficial);
    else afterOfficial();
  }

  var session = readSession();
  if (!session) { ready(); return; }

  var ctrl = null, timer = null;
  var opts = {
    method: "POST",
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ p_scope: SCOPE })
  };
  if (typeof AbortController === "function") {
    ctrl = new AbortController();
    opts.signal = ctrl.signal;
    timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 20000);
  }

  function fail() {
    notice("مش قادر أحمّل أسئلة البنك دلوقتي. حدّث الصفحة وجرّب تاني.");
    ready();
  }

  fetch(SUPABASE_URL + "/rest/v1/rpc/get_bank_items", opts).then(function (res) {
    if (timer) clearTimeout(timer);
    if (!res.ok) { fail(); return; }
    return res.text().then(function (text) {
      var rows = null;
      try { rows = text ? JSON.parse(text) : null; } catch (e) {}
      if (!Array.isArray(rows)) { fail(); return; }
      paint(rows);
    }, fail);
  }, function () { if (timer) clearTimeout(timer); fail(); });
})();
