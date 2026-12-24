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
    var secs = [];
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
      if (wrap && secs.indexOf(wrap) < 0) secs.push(wrap);
    });
    /* قسم كامل فاضي؟ نخفي عنوانه الكبير كمان */
    secs.forEach(function (wrap) {
      var list = [].slice.call(wrap.querySelectorAll(".bank-items"));
      var allEmpty = list.length > 0 && list.every(function (b) {
        return b.style.display === "none" || !b.children.length ||
          (b.children.length === 1 && b.firstElementChild.classList.contains("bank-loading"));
      });
      var h2 = wrap.querySelector("h2");
      if (h2) h2.style.display = allEmpty ? "none" : "";
    });
  }

  function clearLoading() {
    boxes().forEach(function (b) {
      var l = b.querySelector(".bank-loading");
      if (l) l.parentNode.removeChild(l);
    });
  }

  /* صفحة بنك لسه مفيهاش أسئلة: بتظهر رسالة بدل ما الصفحة تفضل فاضية */
  function showEmpty() {
    var el = document.querySelector("[data-bank-empty]");
    if (!el) return false;
    el.hidden = false;
    return true;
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
      return "أسئلة — " + (mm[2] === "exam26" ? "القسم العلمي" : "القسم الأدبي") + " (المذهب " + MD[mm[1]] + ")";
    }
    if (sec === "drills") return "أسئلة الدروس";
    if (sec === "dialogue") return "أسئلة الدايلوج";
    if (sec === "passage") return "أسئلة القطعة (Comprehension)";
    if (sec === "paragraph") return "أسئلة البراجراف";
    if (sec === "essay") return "أسئلة مقالية";
    if (sec === "vocab") return "أسئلة المفردات";
    if (sec === "truefalse") return "أسئلة صح وغلط";
    if (sec === "exam26") return "امتحان — القسم العلمي";
    if (sec === "exam26s") return "امتحان — القسم الأدبي";
    var m = /^n26-(\d+)$/.exec(sec);
    if (m) return "نموذج " + arNum(m[1]);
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
    var TYPE_ORDER = { dialogue: 900, passage: 910, paragraph: 920, essay: 930, truefalse: 940, vocab: 950 };
    if (TYPE_ORDER[sec]) return TYPE_ORDER[sec];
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

  /* بنك لسه فاضي: سطر صغير تحت اسم الوحدة بدل ما تفضل فاضية */
  function emptyNote() {
    if (!document.querySelector("[data-bank-empty]")) return "";
    return '<p class="bank-todo" style="margin:2px 0 0;color:var(--muted);font-size:13.5px">الأسئلة هتتضاف هنا</p>';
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
      else { b.innerHTML = emptyNote(); }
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
    if (!painted) showEmpty();
    return painted;
  }

  /* ---------- أول ٥ أسئلة معاينة للبنك المقفول ---------- */
  var TRIAL_COUNT = 5;

  function callRpc(token, path) {
    return fetch(SUPABASE_URL + path, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      },
      body: JSON.stringify({ p_scope: scope })
    }).then(function (res) {
      if (res.status === 401) { location.href = "auth.html"; return { auth: true }; }
      if (!res.ok) return { ok: false };
      return res.json().then(function (d) { return { ok: true, rows: d }; }, function () { return { ok: false }; });
    }, function () { return { ok: false }; });
  }

  /* يخفي أي صندوق فاضي هو وعنوانه (بعد ما نعرض ٥ أسئلة بس) */
  function hideEmptyBoxes() {
    boxes().forEach(function (b) {
      if (b.children.length) return;
      b.style.display = "none";
      var head = b.previousElementSibling;
      if (head && (/^H[1-6]$/.test(head.tagName) || String(head.className || "").indexOf("bank-sect-title") > -1)) {
        head.style.display = "none";
      }
    });
  }

  function trialBanner(st, shown) {
    var info = (st && st.info) || {};
    var price = info.price == null ? 60 : info.price;
    var bundle = info.bundle_price == null ? 200 : info.bundle_price;
    var d = document.createElement("div");
    d.id = "mzk-trial-banner";
    d.setAttribute("dir", "rtl");
    d.style.cssText = "margin:22px 0 46px;background:linear-gradient(180deg,#131b28,#0d1420);border:1px solid rgba(233,196,106,.35);border-radius:22px;padding:26px 20px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.45);font-family:inherit";
    d.innerHTML =
      '<div style="width:54px;height:54px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(233,196,106,.12);border:1px solid rgba(233,196,106,.35);font-size:24px">🔒</div>' +
      '<h3 style="margin:0 0 8px;color:#e9c46a;font-size:20px">خلصت الأسئلة المجانية</h3>' +
      '<p style="margin:0 0 14px;color:#aeb9c9;font-size:13.5px;line-height:1.9">جرّبت أول ' + arNum(shown) +
      ' أسئلة من ' + (BANK_NAME_HINT || "البنك ده") + '. افتح البنك كامل وكمّل من غير حدود.</p>' +
      '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:0 0 16px">' +
      '<span style="font-size:12.5px;color:#f2e3b6;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.28);border-radius:9px;padding:6px 11px">البنك ده: ' + arNum(price) + ' جنيه</span>' +
      '<span style="font-size:12.5px;color:#f2e3b6;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.28);border-radius:9px;padding:6px 11px">كل البنوك: ' + arNum(bundle) + ' جنيه</span></div>' +
      '<button type="button" id="mzk-trial-cta" style="width:100%;max-width:340px;font-family:inherit;font-size:15px;font-weight:800;color:#1a1206;background:#e9c46a;border:0;border-radius:12px;padding:14px;cursor:pointer">افتح البنك كامل</button>' +
      '<div style="margin-top:12px;font-size:12.5px;color:#9fb0c4">عندك كود اشتراك؟ <button type="button" id="mzk-trial-code" style="background:none;border:0;color:#e9c46a;font-family:inherit;font-size:12.5px;cursor:pointer;text-decoration:underline">اكتبه من هنا</button></div>';

    var cta = d.querySelector("#mzk-trial-cta");
    if (cta) cta.addEventListener("click", function () { if (st && st.render) st.render(); });
    var codeBtn = d.querySelector("#mzk-trial-code");
    if (codeBtn) codeBtn.addEventListener("click", function () { if (st && st.render) st.render({ openCode: true }); });
    return d;
  }

  var BANK_NAME_HINT = "";
  try {
    if (window.__MZK_BANK_NAME__) BANK_NAME_HINT = window.__MZK_BANK_NAME__;
    else {
      var nm = document.querySelector("h1");
      if (nm && nm.innerText) BANK_NAME_HINT = nm.innerText.trim();
    }
  } catch (e) {}

  function showTrial(st, rows) {
    var list = rows.slice(0, TRIAL_COUNT);
    clearLoading();
    fill(list);
    hideEmptyBoxes();
    var host = null;
    boxes().forEach(function (b) { if (b.children.length) host = b; });
    if (host && host.parentNode) host.parentNode.insertBefore(trialBanner(st, list.length), host.nextSibling);
    try { document.dispatchEvent(new CustomEvent("bankItemsReady")); } catch (e) {}
  }

  function run() {
    var s = readSession();
    if (!s) { clearLoading(); tidyEmpty(); return; }

    var state = window.__MZK_LOCK_STATE__ || null;
    var ready = state ? Promise.resolve(state) : Promise.resolve({ locked: false });

    ready.then(function (st) {
      if (st && st.locked) {
        return callRpc(s.access_token, "/rest/v1/rpc/get_bank_trial").then(function (r) {
          if (r && r.auth) return;
          if (r && r.ok && Array.isArray(r.rows) && r.rows.length) { showTrial(st, r.rows); return; }
          if (r && r.ok && Array.isArray(r.rows) && !r.rows.length && showEmpty()) { clearLoading(); tidyEmpty(); return; }
          if (st.render) st.render();            /* مفيش معاينة؟ نرجع للأوفرلاي القديم */
          else { clearLoading(); tidyEmpty(); }
        });
      }
      return callRpc(s.access_token, "/rest/v1/rpc/get_bank_items").then(function (r) {
        if (r && r.auth) return;
        if (!r || !r.ok || !Array.isArray(r.rows)) { fail(); return; }
        clearLoading();
        fill(r.rows);
        try { document.dispatchEvent(new CustomEvent("bankItemsReady")); } catch (e) {}
      });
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
  s.src = "bank-interactive.js?v=18";
  s.async = false;
  (document.head || document.documentElement).appendChild(s);
})();
