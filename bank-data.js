/* ==========================================================
 أسئلة بنوك مذكرة — بتيجي من قاعدة البيانات بعد التأكد من الفتح
 الصفحة نفسها مفيهاش ولا سؤال. المفتاح هنا هو المفتاح العام بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";

  var scriptEl = document.currentScript || document.querySelector('script[src*="bank-data.js"]');
  var scope = (scriptEl && scriptEl.getAttribute("data-scope")) ||
    (location.pathname.split("/").pop() || "").replace(/\.html?$/i, "");
  if (!/question-bank$/.test(scope) && scope !== "nusus-appendix") return;

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.access_token ? s : null;
    } catch (e) { return null; }
  }

  function boxes() { return [].slice.call(document.querySelectorAll(".bank-items")); }

  /* الأقسام الجديدة (data-hide-empty) تفضل مخفية لحد ما أسئلتها تنزل */
  function tidyEmpty() {
    [].slice.call(document.querySelectorAll(".bank-items[data-hide-empty]")).forEach(function (b) {
      var empty = !b.children.length ||
        (b.children.length === 1 && b.firstElementChild.classList.contains("bank-loading"));
      var head = b.previousElementSibling;
      if (head && (/^H[1-6]$/.test(head.tagName) || String(head.className || "").indexOf("section-heading") > -1)) {
        head.style.display = empty ? "none" : "";
      }
      var wrap = b.closest ? b.closest("section") : null;
      if (wrap && wrap.querySelectorAll(".bank-items").length === 1) {
        wrap.style.display = empty ? "none" : "";
      }
    });
  }

  function clearLoading() {
    boxes().forEach(function (b) {
      var l = b.querySelector(".bank-loading");
      if (l) l.parentNode.removeChild(l);
    });
  }

  function fail() {
    clearLoading();
    boxes().forEach(function (b) {
      b.innerHTML = '<p style="color:var(--muted);font-size:14px">مش قادر أحمّل الأسئلة دلوقتي. حدّث الصفحة وجرّب تاني.</p>';
    });
  }


  /* ---- عرض كل الأقسام في صندوق واحد: data-section="*" ---- */
  var SEC_ORDER = { drills: 3, exam26: 1, exam26s: 2 };
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); }); }
  function secLabel(sec) {
    var MD = { "hn": "الحنفي", "sh": "الشافعي" };
    var mm = /^(hn|sh)-(drills|exam26|exam26s)$/.exec(sec);
    if (mm) {
      if (mm[2] === "drills") return "أسئلة الدروس — المذهب " + MD[mm[1]];
      return "بوكليت ٢٠٢٦ — " + (mm[2] === "exam26" ? "القسم العلمي" : "القسم الأدبي") + " (المذهب " + MD[mm[1]] + ")";
    }
    if (sec === "drills") return "أسئلة الدروس";
    if (sec === "exam26") return "امتحان ٢٠٢٦ — القسم العلمي";
    if (sec === "exam26s") return "امتحان ٢٠٢٦ — القسم الأدبي";
    var m = /^n26-(\d+)$/.exec(sec);
    if (m) return "نموذج ٢٠٢٦ — " + arNum(m[1]);
    m = /^s(\d+)$/.exec(sec);
    if (m) return "الوحدة " + arNum(m[1]);
    m = /^q(\d{3})-(.+)$/.exec(sec);
    if (m) return m[2];
    return sec;
  }
  function secRank(sec) {
    var mr = /^(hn|sh)-(drills|exam26|exam26s)$/.exec(sec);
    if (mr) return (mr[1] === "hn" ? 0 : 10) + (mr[2] === "drills" ? 3 : (mr[2] === "exam26" ? 1 : 2));
    if (SEC_ORDER[sec]) return SEC_ORDER[sec];
    var m = /^n26-(\d+)$/.exec(sec); if (m) return 10 + (+m[1]);
    m = /^s(\d+)$/.exec(sec); if (m) return 100 + (+m[1]);
    m = /^q(\d{3})-/.exec(sec); if (m) return 200 + (+m[1]);
    return 1000;
  }
  function injectStyle() {
    if (document.getElementById("bank-sect-style")) return;
    var st = document.createElement("style");
    st.id = "bank-sect-style";
    st.textContent = ".bank-sect-title{font-size:clamp(18px,2.4vw,22px);margin:26px 0 10px;color:var(--text,#f5f5f5);border-inline-start:4px solid var(--gold,#e7bd45);padding-inline-start:10px}" +
      ".bank-sect-title .sect-count{color:var(--muted,#aab2c0);font-size:13px;font-weight:400}" +
      ".bank-sect-title:first-child{margin-top:0}";
    (document.head || document.documentElement).appendChild(st);
  }

  function fill(rows) {
    var bySection = {};
    rows.forEach(function (r) {
      if (!r || !r.html) return;
      (bySection[r.section] = bySection[r.section] || []).push(r.html);
    });
    var painted = 0;
    var allBox = null;
    boxes().forEach(function (b) {
      var key = b.getAttribute("data-section");
      if (key === "*") { allBox = b; return; }
      var list = bySection[key] || [];
      if (list.length) { b.innerHTML = list.join(""); painted += list.length; }
      else { b.innerHTML = ""; }
    });
    if (allBox) {
      injectStyle();
      var claimed = {};
      boxes().forEach(function (b) {
        var k = b.getAttribute("data-section");
        if (k && k !== "*") claimed[k] = 1;
      });
      var extra = allBox.hasAttribute("data-extra");
      var secs = Object.keys(bySection).filter(function (s) { return !extra || !claimed[s]; }).sort(function (a, b) {
        var d = secRank(a) - secRank(b);
        return d !== 0 ? d : a.localeCompare(b);
      });
      var out = "";
      secs.forEach(function (sec) {
        var list = bySection[sec];
        if (!list || !list.length) return;
        out += '<h3 class="bank-sect-title">' + secLabel(sec) +
          (allBox.hasAttribute("data-no-count") ? "" :
            ' <span class="sect-count">' + list.length + ' سؤال</span>') + '</h3>' + list.join("");
        painted += list.length;
      });
      allBox.innerHTML = out;
    }
    tidyEmpty();
    return painted;
  }

  function run() {
    var s = readSession();
    if (!s) { clearLoading(); tidyEmpty(); return; }

    fetch(SUPABASE_URL + "/rest/v1/rpc/get_bank_items", {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
        Authorization: "Bearer " + s.access_token
      },
      body: JSON.stringify({ p_scope: scope })
    }).then(function (res) {
      if (res.status === 401) { location.href = "auth.html"; return null; }
      if (!res.ok) { fail(); return null; }
      return res.json();
    }).then(function (rows) {
      if (!rows) return;
      if (!Array.isArray(rows)) { fail(); return; }
      clearLoading();
      fill(rows);
      try { document.dispatchEvent(new CustomEvent("bankItemsReady")); } catch (e) {}
    }).catch(function () { fail(); });
  }

  function boot() { tidyEmpty(); run(); }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
  window.addEventListener("load", tidyEmpty);
  setTimeout(tidyEmpty, 1200);
  setTimeout(tidyEmpty, 2600);
})();

/* الشكل التفاعلي الموحد لكل البنوك (اختيار + صحح + شوف الإجابة) */
(function () {
  if (window.__MZK_BANK_INTERACTIVE_LOADER__) return;
  window.__MZK_BANK_INTERACTIVE_LOADER__ = true;
  if (document.querySelector('script[src*="bank-interactive.js"]')) return;
  var s = document.createElement("script");
  s.src = "bank-interactive.js?v=8";
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
