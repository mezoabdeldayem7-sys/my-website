/* ==========================================================
 قفل بنوك الأسئلة — مذكرة
 بيتحمّل بعد guard.js في صفحات البنوك. بيتأكد إن الطالب فاتح
 البنك (دفع أو كود)، ولو مش فاتح بيوري صفحة طلب الدفع.
 المفتاح هنا هو المفتاح العام (publishable) بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var WA = "https://wa.me/201098714097";

  var scriptEl = document.currentScript || document.querySelector('script[src*="bank-lock.js"]');
  var scope = (scriptEl && scriptEl.getAttribute("data-scope")) ||
    (location.pathname.split("/").pop() || "").replace(/\.html?$/i, "");
  var SECTION_SCOPE = "nusus-appendix";   /* ملحق تدريبات النصوص: قفل القسم جوه الصفحة، مش الصفحة كلها */
  var sectionMode = scope === SECTION_SCOPE;
  var examsMode = scope === "exams" || scope === "math-official-exams";   /* صفحات الاختبارات: قفل كامل زي البنوك */
  if (!sectionMode && !examsMode && !/question-bank$/.test(scope)) return;

  var BANK_LABEL = {
    "adab-question-bank": "بنك أسئلة الأدب",
    "arabic-aam-question-bank": "بنك أسئلة العربي (عام)",
    "arabic-question-bank": "بنوك أسئلة اللغة العربية",
    "balagha-question-bank": "بنك أسئلة البلاغة",
    "biology-question-bank": "بنك أسئلة الأحياء",
    "chemistry-question-bank": "بنك أسئلة الكيمياء",
    "english-question-bank": "بنك أسئلة الإنجليزية",
    "english-islamic-question-bank": "بنك أسئلة إسلاميك",
    "fiqh-question-bank": "بنك أسئلة الفقه",
    "french-question-bank": "بنك أسئلة الفرنسية",
    "geography-question-bank": "بنك أسئلة الجغرافيا",
    "geology-question-bank": "بنك أسئلة الجيولوجيا",
    "hadith-question-bank": "بنك أسئلة الحديث",
    "history-question-bank": "بنك أسئلة التاريخ",
    "inshaa-question-bank": "بنك أسئلة الإنشاء",
    "math-question-bank": "بنك أسئلة الرياضيات",
    "mirath-question-bank": "بنك أسئلة الميراث",
    "mutalaa-question-bank": "بنك أسئلة المطالعة",
    "nahw-question-bank": "بنك أسئلة النحو",
    "question-bank": "بنك أسئلة الفيزياء",
    "quran-question-bank": "بنك أسئلة القرآن",
    "sarf-question-bank": "بنك أسئلة الصرف",
    "statistics-question-bank": "بنك أسئلة الإحصاء",
    "tafsir-question-bank": "بنك أسئلة التفسير",
    "tawheed-question-bank": "بنك أسئلة التوحيد",
    "nusus-appendix": "ملحق تدريبات النصوص",
    "exams": "الاختبارات",
    "math-official-exams": "امتحانات الرياضيات الرسمية"
  };
  var bankName = BANK_LABEL[scope] || "بنك الأسئلة";
  try { window.__MZK_BANK_NAME__ = bankName; } catch (e) {}

  /* بنوك القائمة اللي بتظهر للمشترك في شاشة «انت مشترك بالفعل» */
  var SUB_BANKS = [
    "nahw-question-bank", "sarf-question-bank", "balagha-question-bank", "adab-question-bank",
    "mutalaa-question-bank", "inshaa-question-bank", "arabic-question-bank", "arabic-aam-question-bank",
    "quran-question-bank", "tafsir-question-bank", "hadith-question-bank", "tawheed-question-bank",
    "fiqh-question-bank", "mirath-question-bank", "history-question-bank", "geography-question-bank",
    "math-question-bank", "question-bank", "chemistry-question-bank", "biology-question-bank",
    "geology-question-bank", "statistics-question-bank", "english-question-bank",
    "english-islamic-question-bank", "french-question-bank", "exams"
  ];

  var root = document.documentElement;
  /* الصفحة بتفضل ظاهرة: القفل بقى بانر بعد أول ٥ أسئلة، والأوفرلاي بقى احتياطي فقط */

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

  function uidFromToken(token) {
    try {
      var p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      var json = decodeURIComponent(atob(p).split("").map(function (c) {
        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(""));
      return JSON.parse(json).sub || null;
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
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 12000);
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

  function uploadProof(token, file) {
    var uid = uidFromToken(token);
    if (!uid) return Promise.resolve({ ok: false, path: null });
    var ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    var path = uid + "/" + scope + "-" + Date.now() + "." + ext;
    var url = SUPABASE_URL + "/storage/v1/object/payment-proofs/" + path.split("/").map(encodeURIComponent).join("/");
    return fetch(url, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: "Bearer " + token,
        "Content-Type": file.type || "image/jpeg",
        "x-upsert": "false"
      },
      body: file
    }).then(function (res) {
      return { ok: res.ok, path: res.ok ? path : null };
    }, function () { return { ok: false, path: null }; });
  }

  var CSS = [
    "html.mzk-lock-on,html.mzk-lock-on body{background:#080b11!important;overflow:hidden!important}",
    "html.mzk-lock-on body{visibility:hidden!important}",
    ".mzk-lock{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-start;justify-content:center;",
    "padding:24px 18px;background:#080b11;direction:rtl;visibility:visible!important;overflow:auto;",
    "font-family:Cairo,Tajawal,system-ui,-apple-system,'Segoe UI',sans-serif}",
    ".mzk-lock-card{width:min(560px,100%);box-sizing:border-box;background:#111824;text-align:right;",
    "border:1px solid rgba(233,196,106,.22);border-radius:22px;padding:26px 22px 22px;box-shadow:0 26px 70px rgba(0,0,0,.55);margin:auto}",
    ".mzk-lock-ico{width:56px;height:56px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;",
    "justify-content:center;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.30)}",
    ".mzk-lock-card h1{margin:0 0 6px;font-size:21px;color:#e9c46a;font-weight:800;text-align:center}",
    ".mzk-lock-card .mzk-sub{margin:0 0 16px;font-size:13.5px;line-height:1.8;color:#aeb9c9;text-align:center}",
    ".mzk-price{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:0 0 16px}",
    ".mzk-chip{font-size:12.5px;color:#f2e3b6;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.28);border-radius:9px;padding:6px 11px}",
    ".mzk-plan{display:grid;gap:8px;margin:0 0 14px}",
".mzk-plan label{display:flex;align-items:center;gap:10px;background:#0c1219;border:1px solid rgba(174,185,201,.2);",
    "border-radius:12px;padding:11px 13px;cursor:pointer;font-size:13.5px;color:#dfe6ef}",
".mzk-plan label.on{border-color:#e9c46a;background:rgba(233,196,106,.08)}",
".mzk-plan input{accent-color:#e9c46a;width:16px;height:16px}",
".mzk-plan .mzk-plan-price{margin-inline-start:auto;color:#ffdf83;font-weight:700}",
".mzk-pay{background:#0c1219;border:1px solid rgba(174,185,201,.18);border-radius:14px;padding:12px 14px;margin:0 0 14px}",
    ".mzk-pay-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 0;font-size:13.5px;color:#d6dee9}",
    ".mzk-pay-row+.mzk-pay-row{border-top:1px dashed rgba(174,185,201,.16)}",
    ".mzk-pay-num{direction:ltr;font-family:monospace;font-size:15px;color:#ffdf83;letter-spacing:.6px}",
    ".mzk-copy{font-family:inherit;font-size:11.5px;color:#1a1206;background:#e9c46a;border:0;border-radius:8px;padding:5px 9px;cursor:pointer}",
    ".mzk-note{font-size:12.5px;color:#aeb9c9;line-height:1.8;margin:0 0 14px}",
    ".mzk-field{margin:0 0 12px}",
    ".mzk-field label{display:block;font-size:12.5px;color:#aeb9c9;margin:0 0 6px}",
    ".mzk-in{width:100%;box-sizing:border-box;background:#0c1219;color:#f4f6fa;border:1px solid rgba(174,185,201,.28);",
    "border-radius:12px;padding:12px 14px;font-family:inherit;font-size:15px;outline:none}",
    ".mzk-in:focus{border-color:#e9c46a;box-shadow:0 0 0 3px rgba(233,196,106,.12)}",
    ".mzk-file{width:100%;box-sizing:border-box;background:#0c1219;color:#c9d3e0;border:1px dashed rgba(174,185,201,.35);",
    "border-radius:12px;padding:11px 12px;font-family:inherit;font-size:13px}",
    ".mzk-btn{width:100%;font-family:inherit;font-size:15px;font-weight:800;color:#1a1206;background:#e9c46a;",
    "border:0;border-radius:12px;padding:14px;cursor:pointer;margin-top:4px}",
    ".mzk-btn:hover{background:#f0d489}.mzk-btn[disabled]{opacity:.6;cursor:progress}",
    ".mzk-msg{margin-top:11px;font-size:13px;line-height:1.8;min-height:20px}",
    ".mzk-status{background:rgba(233,196,106,.08);border:1px solid rgba(233,196,106,.28);border-radius:14px;",
    "padding:14px;margin:0 0 14px;font-size:13.5px;line-height:1.9;color:#e8eef7}",
    ".mzk-status b{color:#ffdf83}",
    ".mzk-support{margin-top:14px;font-size:12.5px;color:#aeb9c9;text-align:center;line-height:1.9}",
    ".mzk-support a{color:#e9c46a;text-decoration:none;border-bottom:1px dashed rgba(233,196,106,.55)}",
    ".mzk-alt{margin-top:12px;text-align:center;font-size:12.5px}",
    ".mzk-alt button{background:none;border:0;color:#9fb0c4;font-family:inherit;font-size:12.5px;cursor:pointer;text-decoration:underline}",
    ".mzk-count{display:flex;align-items:center;gap:8px;justify-content:center;flex-wrap:wrap;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.28);color:#f2e3b6;font-family:Cairo,Tajawal,system-ui,sans-serif;font-size:13px;padding:9px 14px;border-radius:12px;margin:12px auto;max-width:720px;direction:rtl;line-height:1.7}",
    ".mzk-count b{color:#ffdf83}",
    ".mzk-count span{color:#c8d2df}",
    ".mzk-count.mzk-count-out{background:rgba(255,120,120,.10);border-color:rgba(255,120,120,.30)}",
    ".mzk-count.mzk-count-out b{color:#ff9b9b}",
    ".mzk-lock-inline{position:static;inset:auto;display:block;background:transparent;padding:0;margin:8px 0 0;overflow:visible}",
    ".mzk-lock-inline .mzk-lock-card{margin:0 auto;max-width:620px;background:transparent;border:0;box-shadow:none;padding:4px 0 0}",
    ".mzk-code{margin-top:12px;display:none}",
    ".mzk-code.on{display:block}",
    ".mzk-subhead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:16px 0 8px;font-size:13px;color:#ffdf83;font-weight:700}",
    ".mzk-banks{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:0 0 6px}",
    ".mzk-banks a{display:block;text-align:center;text-decoration:none;font-size:12.5px;color:#dfe6ef;background:#0c1219;",
    "border:1px solid rgba(174,185,201,.20);border-radius:10px;padding:9px 6px;line-height:1.4}",
    ".mzk-banks a:hover{border-color:rgba(233,196,106,.55);color:#ffdf83}",
    ".mzk-banks a.on{border-color:#e9c46a;background:rgba(233,196,106,.12);color:#ffdf83;font-weight:700}",
    ".mzk-subline{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:10px 0 0;font-size:12px;color:#9fb0c4}",
    ".mzk-subline a{color:#e9c46a;text-decoration:none;border-bottom:1px dashed rgba(233,196,106,.5)}"
  ].join("");

  var ICON = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#e9c46a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2.5"></rect><path d="M2.5 10.5h19"></path><path d="M6 14.5h4"></path></svg>';

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function ar(n) { return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }

  /* ---------- العد التنازلي لمدة الاشتراك ---------- */
  var END_PREFIX = "mzk.end.";
  var lastEndsAt = null;
  function rememberEnd(sc, endsAt) {
    try { if (endsAt) localStorage.setItem(END_PREFIX + sc, String(endsAt)); } catch (e) {}
  }
  function storedEnd(sc) {
    try { return localStorage.getItem(END_PREFIX + sc) || null; } catch (e) { return null; }
  }
  function daysLeft(endsAt) {
    if (!endsAt) return null;
    var ms = new Date(endsAt).getTime() - Date.now();
    if (isNaN(ms)) return null;
    return Math.max(0, Math.ceil(ms / 86400000));
  }
  function endDateText(endsAt) {
    try {
      var d = new Date(endsAt);
      return ar(d.getDate()) + "/" + ar(d.getMonth() + 1) + "/" + ar(d.getFullYear());
    } catch (e) { return ""; }
  }
  function showCountdown(endsAt, label) {
    var d = daysLeft(endsAt);
    if (d === null) return;
    var el = document.getElementById("mzk-count");
    if (!el) {
      el = document.createElement("div");
      el.id = "mzk-count";
      var anchorEl = document.querySelector("header") || document.querySelector(".topbar") || (document.body ? document.body.firstElementChild : null);
      if (anchorEl && anchorEl.parentNode) anchorEl.parentNode.insertBefore(el, anchorEl.nextSibling);
      else (document.body || root).appendChild(el);
    }
    el.className = "mzk-count" + (d <= 0 ? " mzk-count-out" : "");
    el.innerHTML = d > 0
      ? "<b>" + esc(label) + " مفتوح</b><span>· فاضل " + ar(d) + " يوم في الاشتراك</span>"
      : "<b>الاشتراك خلص</b><span>· جدد الشهر</span>";
  }

  function statusText(st) {
    if (st === "new") return "طلبك وصل وبيتراجع. البنك هيفتح على حسابك أول ما الدفع يتأكد.";
    if (st === "approved") return "طلبك اتقبل والبنك اتفتح على حسابك. حدّث الصفحة.";
    if (st === "rejected") return "الطلب ده اترفض.";
    return "";
  }

  /* ---------- شاشة المشترك: «انت مشترك بالفعل» بدل شاشة الدفع ---------- */
  var SUB_ICON = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#e9c46a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>';

  /* اشتراك ساري؟ بنسأل على الباقة (*) — لو الطالب مشترك فعلًا مش بنوريه شاشة دفع */
  function activeSub(s) {
    return call("/rest/v1/rpc/my_access", s.access_token, { p_scope: "*" }).then(function (res) {
      if (!res || !res.ok || res.status === 401) return null;
      var d = res.data || {};
      if (d.admin === true) return null;                       /* الأدمن مش محتاج الشاشة دي */
      if (d.active !== true) return null;                      /* active = الاشتراك ساري؛ paid لوحدها معناها إن البنك مدفوع */
      var endsAt = d.ends_at || null;
      if (endsAt && daysLeft(endsAt) <= 0) return null;        /* الاشتراك خلص: ترجع شاشة الدفع */
      return { ends_at: endsAt };
    }, function () { return null; });
  }

  function renderSubscriber(sub, session, mount) {
    var paint = function () {
      var style = document.createElement("style");
      style.textContent = CSS;
      (document.head || root).appendChild(style);
      if (!mount) root.className = (root.className ? root.className + " " : "") + "mzk-lock-on";

      var endsAt = sub && sub.ends_at ? sub.ends_at : null;
      var left = daysLeft(endsAt);
      var statusLine = endsAt
        ? "اشتراكك شغال لحد <b>" + esc(endDateText(endsAt)) + "</b>" +
          (left !== null ? " · فاضل <b>" + ar(left) + " يوم</b>" : "")
        : "اشتراكك شغال على كل البنوك.";

      var chips = SUB_BANKS.map(function (sc) {
        var on = sc === scope;
        var href = sc === "exams" ? "exams.html" : sc + ".html";
        return '<a class="mzk-bank' + (on ? " on" : "") + '" href="' + esc(href) + '">' +
          esc(BANK_LABEL[sc] || sc) + "</a>";
      }).join("");

      var wrap = document.createElement("div");
      wrap.className = "mzk-lock" + (mount ? " mzk-lock-inline" : "");
      wrap.id = "mzk-sub";
      wrap.innerHTML = '<div class="mzk-lock-card">' +
        '<div class="mzk-lock-ico">' + SUB_ICON + "</div>" +
        "<h1>انت مشترك بالفعل</h1>" +
        '<p class="mzk-sub">افتح وحل يا بطل — حسابك مفتوح على كل البنوك.</p>' +
        '<div class="mzk-status">' + statusLine + "</div>" +
        '<div class="mzk-subhead"><span>كل البنوك مفتوحة</span><span style="font-weight:400;color:#9fb0c4">دوس على البنك اللي عايزه</span></div>' +
        '<div class="mzk-banks">' + chips + "</div>" +
        '<div class="mzk-subline"><a href="index.html">الرئيسية</a><a href="' + WA + '" target="_blank" rel="noopener">كلمنا على واتساب</a></div>' +
        "</div>";
      if (mount) mount.appendChild(wrap);
      else (document.body || root).appendChild(wrap);
      try { reveal(); } catch (e) {}
    };
    if (document.body) paint();
    else document.addEventListener("DOMContentLoaded", paint);
  }

  function render(info, session, mount, opts) {
    opts = opts || {};
    var paint = function () {
      var style = document.createElement("style");
      style.textContent = CSS;
      (document.head || root).appendChild(style);
      if (!mount) root.className = (root.className ? root.className + " " : "") + "mzk-lock-on";

      var req = info && info.request;
      var price = info && info.price != null ? info.price : (examsMode ? 10 : 60);
      var days = info && info.days != null ? info.days : 30;
      var bundlePrice = info && info.bundle_price != null ? info.bundle_price : 200;
      var bundleDays = info && info.bundle_days != null ? info.bundle_days : 30;
      var months = Math.max(1, Math.round(days / 30));
      var bmonths = Math.max(1, Math.round(bundleDays / 30));
      var isBundleReq = !!(req && req.scope === '*');

      var payRows = "";
      if (info && info.vodafone) {
        payRows += '<div class="mzk-pay-row"><span>فودافون كاش</span><span class="mzk-pay-num">' + esc(info.vodafone) +
          '</span><button class="mzk-copy" type="button" data-copy="' + esc(info.vodafone) + '">نسخ</button></div>';
      }
      if (info && info.instapay) {
        payRows += '<div class="mzk-pay-row"><span>إنستاباي</span><span class="mzk-pay-num">' + esc(info.instapay) +
          '</span><button class="mzk-copy" type="button" data-copy="' + esc(info.instapay) + '">نسخ</button></div>';
      }
      if (!payRows) {
        payRows = '<div class="mzk-pay-row"><span>أرقام الدفع هتظهر هنا قريب. كلم الدعم على واتساب.</span></div>';
      }

      var statusBox = "";
      var formOpen = true;
      if (req && req.status === "new") {
        statusBox = '<div class="mzk-status"><b>طلبك تحت المراجعة</b><br>' + statusText("new") +
          '<br><span style="color:#9fb0c4;font-size:12.5px">' + (isBundleReq ? "باقة كل البنوك" : esc(bankName)) +
          ' · الرقم اللي حوّلت منه: ' + esc(req.sender_number) +
          ' · السعر: ' + ar(req.price_egp) + ' جنيه</span></div>';
        formOpen = false;
      } else if (req && req.status === "approved") {
        statusBox = '<div class="mzk-status"><b>تم تأكيد الدفع ✓</b><br>' + statusText("approved") + '</div>';
        formOpen = false;
      } else if (req && req.status === "rejected") {
        statusBox = '<div class="mzk-status"><b>الطلب اترفض</b><br>' + statusText("rejected") +
          (req.note ? '<br>السبب: ' + esc(req.note) : '') + '<br>تقدر تبعت طلب جديد من تحت.</div>';
      }

      var expiredNote = "";
      var leftDays = daysLeft(lastEndsAt);
      if (leftDays !== null && leftDays <= 0) {
        expiredNote = '<div class="mzk-status"><b>اشتراكك انتهى</b><br>خلص يوم ' + esc(endDateText(lastEndsAt)) +
          '. جدد الشهر من هنا وافتح ' + esc(bankName) + ' تاني.</div>';
      }

      var wrap = document.createElement("div");
      wrap.className = "mzk-lock" + (mount ? " mzk-lock-inline" : "");
      wrap.innerHTML = '<div class="mzk-lock-card">' +
        '<div class="mzk-lock-ico">' + ICON + "</div>" +
        "<h1>افتح " + esc(bankName) + "</h1>" +
        '<p class="mzk-sub">حوّل المبلغ على الرقم اللي تحت، وبعدها ابعت الطلب مع صورة التحويل.</p>' +
        '<div class="mzk-price"><span class="mzk-chip">' + (examsMode ? "كل الاختبارات: " : "البنك ده: ") + ar(price) + " جنيه</span>" +
        (examsMode ? "" : '<span class="mzk-chip">كل البنوك: ' + ar(bundlePrice) + " جنيه</span>") + "</div>" +
        (formOpen && !examsMode ?
          '<div class="mzk-plan" id="mzk-plan">' +
          '<label class="on"><input type="radio" name="mzk-plan" value="one" checked><span>' + esc(bankName) + "</span>" +
          '<span class="mzk-plan-price">' + ar(price) + " جنيه · " + (months <= 1 ? "شهر" : ar(months) + " شهر") + "</span></label>" +
          '<label><input type="radio" name="mzk-plan" value="bundle"><span>كل البنوك (باقة كاملة)</span>' +
          '<span class="mzk-plan-price">' + ar(bundlePrice) + " جنيه · " + (bmonths <= 1 ? "شهر" : ar(bmonths) + " شهر") + "</span></label>" +
          "</div>" : "") +
        '<div class="mzk-pay">' + payRows + "</div>" +
        (info && info.note ? '<p class="mzk-note">' + esc(info.note) + "</p>" : "") +
        expiredNote +
        statusBox +
        (formOpen ?
          '<div class="mzk-field"><label for="mzk-sender">الرقم اللي حوّلت منه</label>' +
          '<input class="mzk-in" id="mzk-sender" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" autocomplete="off"></div>' +
          '<div class="mzk-field"><label for="mzk-proof">صورة تأكيد التحويل</label>' +
          '<input class="mzk-file" id="mzk-proof" type="file" accept="image/*"></div>' +
          '<button class="mzk-btn" id="mzk-pay-btn" type="button">ادفع الطلب</button>' +
          '<div class="mzk-msg" id="mzk-msg"></div>'
          : '<div class="mzk-msg" id="mzk-msg"></div>') +
        '<div class="mzk-support">لو البنك ماتفتحش خلال ٢٤ ساعة كلم الدعم على ' +
        '<a href="' + WA + '" target="_blank" rel="noopener">واتساب</a></div>' +
        '<div class="mzk-alt"><button type="button" id="mzk-code-toggle">عندك كود اشتراك؟ اكتبه من هنا</button></div>' +
        '<div class="mzk-code" id="mzk-code-box">' +
        '<div class="mzk-field"><label for="mzk-code">كود الاشتراك</label>' +
        '<input class="mzk-in" id="mzk-code" type="text" dir="ltr" maxlength="24" placeholder="اكتب الكود" autocomplete="off"></div>' +
        '<button class="mzk-btn" id="mzk-code-btn" type="button" style="background:#2a3342;color:#e8eef7">تأكيد الكود</button>' +
        '<div class="mzk-msg" id="mzk-code-msg"></div></div>' +
        "</div>";
      if (!mount) {
        /* لو الكارت اتركب قبل كده (نداءين متتاليين)، منسيبش نسختين فوق بعض */
        var oldLocks = root.querySelectorAll(".mzk-lock");
        for (var oi = 0; oi < oldLocks.length; oi++) {
          if (oldLocks[oi] !== wrap && oldLocks[oi].parentNode) oldLocks[oi].parentNode.removeChild(oldLocks[oi]);
        }
      }
      (mount || root).appendChild(wrap);

      var msg = wrap.querySelector("#mzk-msg");
      function say(text, ok) {
        if (!msg) return;
        msg.textContent = text || "";
        msg.style.color = ok ? "#7ee2b8" : "#ff9b9b";
      }

      wrap.querySelectorAll('#mzk-plan input').forEach(function (r) {
        r.addEventListener("change", function () {
          wrap.querySelectorAll("#mzk-plan label").forEach(function (l) { l.classList.remove("on"); });
          if (r.checked && r.parentNode) r.parentNode.classList.add("on");
        });
      });

      wrap.querySelectorAll("[data-copy]").forEach(function (b) {
        b.addEventListener("click", function () {
          var v = b.getAttribute("data-copy") || "";
          try {
            if (navigator.clipboard) navigator.clipboard.writeText(v);
            else {
              var t = document.createElement("textarea");
              t.value = v; document.body.appendChild(t); t.select();
              document.execCommand("copy"); t.remove();
            }
            b.textContent = "اتنسخ";
            setTimeout(function () { b.textContent = "نسخ"; }, 1500);
          } catch (e) {}
        });
      });

      var payBtn = wrap.querySelector("#mzk-pay-btn");
      if (payBtn) {
        payBtn.addEventListener("click", function () {
          var planEl = wrap.querySelector('input[name="mzk-plan"]:checked');
          var wantBundle = !!(planEl && planEl.value === "bundle");
          var sender = (wrap.querySelector("#mzk-sender").value || "").trim();
          var fileInput = wrap.querySelector("#mzk-proof");
          var file = fileInput && fileInput.files && fileInput.files[0];
          if (sender.replace(/\D/g, "").length < 8) { say("اكتب الرقم اللي حوّلت منه صح."); return; }
          if (!file) { say("ارفع صورة تأكيد التحويل."); return; }
          if (file.size > 6 * 1024 * 1024) { say("الصورة كبيرة أوي. خليها أقل من ٦ ميجا."); return; }

          payBtn.disabled = true;
          say("بنرفع الصورة…", true);
          var s = readSession();
          if (!s) { location.href = "auth.html"; return; }
          uploadProof(s.access_token, file).then(function (up) {
            if (!up.ok) { payBtn.disabled = false; say("مش قادر أرفع الصورة. جرّب تاني."); return; }
            say("بنبعت الطلب…", true);
            return call("/rest/v1/rpc/submit_payment_request", s.access_token, {
              p_scope: scope, p_sender: sender, p_path: up.path, p_bundle: wantBundle
            }).then(function (res) {
              payBtn.disabled = false;
              if (!res) { say("مش قادر أوصل للسيرفر. جرّب تاني."); return; }
              if (res.status === 401) { location.href = "auth.html"; return; }
              var d = res.data || {};
              if (res.ok && d.ok) {
                say("تمام ✓ طلبك وصل. البنك هيفتح أول ما الدفع يتأكد.", true);
                setTimeout(function () { location.reload(); }, 1400);
                return;
              }
              var err = d.error || "";
              if (err === "pending") say("عندك طلب مستني المراجعة بالفعل.");
              else if (err === "bad_number") say("اكتب الرقم اللي حوّلت منه صح.");
              else if (err === "banned") say("حسابك موقوف على مذكرة.");
              else if (err === "not_logged_in") location.href = "auth.html";
              else say("مش قادر أبعت الطلب دلوقتي. جرّب تاني.");
            });
          });
        });
      }

      var toggle = wrap.querySelector("#mzk-code-toggle");
      var codeBox = wrap.querySelector("#mzk-code-box");
      if (toggle && codeBox) {
        toggle.addEventListener("click", function () { codeBox.classList.toggle("on"); });
        var codeMsg = wrap.querySelector("#mzk-code-msg");
        function sayCode(text, ok) {
          codeMsg.textContent = text || "";
          codeMsg.style.color = ok ? "#7ee2b8" : "#ff9b9b";
        }
        var codeBtn = wrap.querySelector("#mzk-code-btn");
        var input = wrap.querySelector("#mzk-code");
        function submitCode() {
          var code = (input.value || "").trim();
          if (!code) { sayCode("اكتب الكود الأول."); return; }
          var s = readSession();
          if (!s) { location.href = "auth.html"; return; }
          codeBtn.disabled = true;
          sayCode("بنراجع الكود…", true);
          call("/rest/v1/rpc/redeem_access_code", s.access_token, { p_code: code }).then(function (res) {
            codeBtn.disabled = false;
            if (!res) { sayCode("مش قادر أوصل للسيرفر. جرّب تاني."); return; }
            if (res.status === 401) { location.href = "auth.html"; return; }
            var d = res.data || {};
            if (res.ok && d.ok) { sayCode("تمام ✓ البنك اتفتح. بنحمّل الأسئلة…", true); setTimeout(function () { location.reload(); }, 700); return; }
            var err = d.error || "";
            if (err === "not_found") sayCode("الكود مش صح. اتأكد من الحروف وجرّب تاني.");
            else if (err === "used") sayCode("الكود ده مستخدم على حساب تاني.");
            else if (err === "revoked") sayCode("الكود ده ملغي. كلّمنا على واتساب لو محتاج مساعدة.");
            else if (err === "code_expired") sayCode("الكود ده انتهت صلاحيته.");
            else if (err === "banned") sayCode("حسابك موقوف على مذكرة.");
            else sayCode("مش قادر أفتح الكود دلوقتي. جرّب تاني.");
          });
        }
        codeBtn.addEventListener("click", submitCode);
        input.addEventListener("keydown", function (e) { if (e.key === "Enter") submitCode(); });
      }

      var codeBoxEl = wrap.querySelector("#mzk-code-box");
      if (opts.openCode && codeBoxEl) {
        codeBoxEl.classList.add("on");
        try { var ci = codeBoxEl.querySelector("#mzk-code"); if (ci) ci.focus(); } catch (e) {}
      }
      reveal();
    };

    if (document.body) paint();
    else document.addEventListener("DOMContentLoaded", paint);
  }

  /* ---------- وضع الملحق: نقفل قسم #l19 بس، وباقي صفحة النصوص بيفضل مفتوح ---------- */
  function appendixBody(sec) {
    var kids = [];
    for (var i = 0; i < sec.children.length; i++) {
      var el = sec.children[i];
      if (/^H2$/.test(el.tagName)) continue;   /* عنوان الملحق بيفضل ظاهر */
      kids.push(el);
    }
    return kids;
  }
  function hideAppendix(sec) {
    appendixBody(sec).forEach(function (el) { el.style.display = "none"; });
  }
  function lockAppendix(info, s) {
    var sec = document.getElementById("l19");
    if (!sec) { reveal(); return; }
    hideAppendix(sec);
    var mount = document.createElement("div");
    mount.id = "mzk-appendix-lock";
    sec.appendChild(mount);
    render(info, s, mount);
  }
  function gateAppendix() {
    var sec = document.getElementById("l19");
    if (!sec) return;                          /* مفيش قسم؟ الصفحة تفضل زي ما هي */
    var s = readSession();
    if (!s) { hideAppendix(sec); return; }     /* الحارس بيرجّعه لتسجيل الدخول */
    call("/rest/v1/rpc/my_access", s.access_token, { p_scope: scope }).then(function (res) {
      if (!res || res.status === 401) { reveal(); return; }   /* مشكلة شبكة؟ منقفلش على الطالب */
      var d = res.data || {};
      if (d.ends_at) { rememberEnd(scope, d.ends_at); lastEndsAt = d.ends_at; }
      if (d.paid === false || d.active === true) { reveal(); if (d.ends_at) showCountdown(d.ends_at, bankName); return; }
      activeSub(s).then(function (sub) {
        if (sub) { renderSubscriber(sub, s, null); return; }
        call("/rest/v1/rpc/get_bank_payment_info", s.access_token, { p_scope: scope }).then(function (info) {
          lockAppendix((info && info.ok && info.data) ? info.data : null, s);
        }, function () { lockAppendix(null, s); });
      });
    });
  }

  function run() {
    if (sectionMode) { gateAppendix(); return; }
    var s = readSession();
    if (!s) { reveal(); window.__MZK_LOCK_STATE__ = Promise.resolve({ locked: false }); return; }

    /* بنسلّم حالة القفل لـbank-data.js: هو اللي بيرسم أول ٥ أسئلة + البانر،
       ولو مفيش أسئلة معاينة بيرجع للأوفرلاي القديم (render) */
    var statePromise = call("/rest/v1/rpc/my_access", s.access_token, { p_scope: scope }).then(function (res) {
      if (!res || res.status === 401) { reveal(); return { locked: false }; }
      var d = res.data || {};
      var endsAt = d.ends_at || null;
      if (endsAt) rememberEnd(scope, endsAt);
      lastEndsAt = endsAt || storedEnd(scope);
      if (d.paid === false || d.active === true) { reveal(); if (endsAt) showCountdown(endsAt, bankName); return { locked: false }; }

      return activeSub(s).then(function (sub) {
        if (sub) {
          /* مشترك فعلًا: بنعرض حالة الاشتراك + كل البنوك، ومفيش أي زرار دفع */
          try { renderSubscriber(sub, s, null); } catch (e) {}
          return { locked: true, sub: true, info: null, render: function () { renderSubscriber(sub, s, null); } };
        }
        return call("/rest/v1/rpc/get_bank_payment_info", s.access_token, { p_scope: scope }).then(function (info) {
          var infoData = (info && info.ok && info.data) ? info.data : null;
          return { locked: true, info: infoData, render: function (o) { render(infoData, s, null, o); } };
        }, function () {
          return { locked: true, info: null, render: function (o) { render(null, s, null, o); } };
        });
      });
    }, function () { reveal(); return { locked: false }; });

    if (examsMode) {
      /* مفيش bank-data.js في صفحات الاختبارات، فالقفل بيتولّى الرسم بنفسه */
      window.__MZK_LOCK_STATE__ = statePromise.then(function (st) {
        if (st && st.locked && typeof st.render === "function") {
          try { st.render(); } catch (e) {}
        }
        return st;
      });
    } else {
      window.__MZK_LOCK_STATE__ = statePromise;
    }
  }

  run();
})();
