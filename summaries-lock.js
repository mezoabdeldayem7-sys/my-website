/* ==========================================================
 قفل المختصرات — مذكرة
 نفس نظام قفل بنوك الأسئلة بالظبط (my_access / get_bank_payment_info /
 submit_payment_request / redeem_access_code)، بس على نطاق «مختصرات كل مادة»:
 كل مادة ليها سعرها وحالتها (مدفوع/مجاني) من لوحة الأدمن.

 أوضاع الشغل (data-mode على وسم السكريبت):
   page   → صفحات المختصرات نفسها: الصفحة تتقفل وتظهر شاشة الدفع.
   button → صفحات الدروس: علامة 🔒 على زر المختصر + شاشة دفع عند الضغط.

 ?lockpreview=1 بتعرض الشكل بس (معاينة تصميم) — مابتفكش قفل ولا بتفتح حاجة.
 المفتاح اللي هنا هو المفتاح العام (publishable) بس.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var WA = "https://wa.me/201098714097";
  var FALLBACK_PRICE = 20;
  var FALLBACK_DAYS = 30;

  var scriptEl = document.currentScript || document.querySelector('script[src*="summaries-lock.js"]');
  var mode = (scriptEl && scriptEl.getAttribute("data-mode")) || "page";
  var PREVIEW = /[?&]lockpreview=1/.test(location.search);
  var root = document.documentElement;

  var page = (location.pathname.split("/").pop() || "").toLowerCase();
  if (/^(admin|auth|logout|maintenance|404)\.html?$/.test(page)) return;

  /* ---------- المواد: النطاق + الاسم اللي بيظهر للطالب ---------- */
  var SUBJECTS = {
    physics:      ["physics-summaries",      "مختصرات الفيزياء"],
    chemistry:    ["chemistry-summaries",    "مختصرات الكيمياء"],
    biology:      ["biology-summaries",      "مختصرات الأحياء"],
    math:         ["math-summaries",         "مختصرات الرياضيات"],
    english:      ["english-summaries",      "مختصرات الإنجليزية"],
    french:       ["french-summaries",       "مختصرات الفرنسية"],
    arabic:       ["arabic-aam-summaries",   "مختصرات العربي (عام)"],
    nahw:         ["nahw-summaries",         "مختصرات النحو"],
    sarf:         ["sarf-summaries",         "مختصرات الصرف"],
    balagha:      ["balagha-summaries",      "مختصرات البلاغة"],
    adab:         ["adab-summaries",         "مختصرات الأدب"],
    inshaa:       ["inshaa-summaries",       "مختصرات الإنشاء"],
    mutalaa:      ["mutalaa-summaries",      "مختصرات المطالعة"],
    history:      ["history-summaries",      "مختصرات التاريخ"],
    geography:    ["geography-summaries",    "مختصرات الجغرافيا"],
    statistics:   ["statistics-summaries",   "مختصرات الإحصاء"],
    tafsir:       ["tafsir-summaries",       "مختصرات التفسير"],
    fiqh:         ["fiqh-summaries",         "مختصرات الفقه"],
    hadith:       ["hadith-summaries",       "مختصرات الحديث"],
    tawheed:      ["tawheed-summaries",      "مختصرات التوحيد"],
    mirath:       ["mirath-summaries",       "مختصرات الميراث"]
  };

  function subjectOf(file) {
    var f = String(file || "").toLowerCase().split("?")[0].split("#")[0].split("/").pop();
    if (!f) return null;
    if (/^arabic-aam/.test(f)) return "arabic";
    if (/^islamic-/.test(f)) return "english";          /* قسم Islamic تبع الإنجليزي */
    if (/^ch\d+[-.]/.test(f) || /^lesson\d/.test(f) || /^summary\.html?$/.test(f) || /^electric/.test(f)) return "physics";
    var tok = (f.match(/^[a-z]+/) || [""])[0];
    return SUBJECTS[tok] ? tok : null;
  }

  function scopeOf(sub) { return SUBJECTS[sub][0]; }
  function labelOf(sub) { return SUBJECTS[sub][1]; }

  /* ---------- أدوات ---------- */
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

  function uploadProof(token, file, scope) {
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

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function ar(n) { return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; }); }

  var CSS = [
    "html.mzk-sum-lock,html.mzk-sum-lock body{background:#080b11!important;overflow:hidden!important}",
    "html.mzk-sum-lock body{visibility:hidden!important}",
    ".mzk-lock{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:flex-start;justify-content:center;",
    "padding:24px 18px;background:#080b11;direction:rtl;visibility:visible!important;overflow:auto;",
    "font-family:Cairo,Tajawal,system-ui,-apple-system,'Segoe UI',sans-serif}",
    ".mzk-lock.mzk-modal{background:rgba(4,7,12,.86);backdrop-filter:blur(3px)}",
    ".mzk-lock-card{width:min(560px,100%);box-sizing:border-box;background:#111824;text-align:right;",
    "border:1px solid rgba(233,196,106,.22);border-radius:22px;padding:26px 22px 22px;box-shadow:0 26px 70px rgba(0,0,0,.55);margin:auto;position:relative}",
    ".mzk-close{position:absolute;top:10px;inset-inline-start:12px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(174,185,201,.28);",
    "background:#0c1219;color:#c9d3e0;font-size:18px;line-height:1;cursor:pointer}",
    ".mzk-lock-ico{width:56px;height:56px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;",
    "justify-content:center;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.30)}",
    ".mzk-lock-card h1{margin:0 0 6px;font-size:21px;color:#e9c46a;font-weight:800;text-align:center}",
    ".mzk-lock-card .mzk-sub{margin:0 0 16px;font-size:13.5px;line-height:1.8;color:#aeb9c9;text-align:center}",
    ".mzk-price{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:0 0 16px}",
    ".mzk-chip{font-size:12.5px;color:#f2e3b6;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.28);border-radius:9px;padding:6px 11px}",
    ".mzk-chip.mzk-prev{color:#9fb0c4;background:rgba(159,176,196,.10);border-color:rgba(159,176,196,.28)}",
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
    ".mzk-code{margin-top:12px;display:none}",
    ".mzk-code.on{display:block}",
    ".mzk-count{display:flex;align-items:center;gap:8px;justify-content:center;flex-wrap:wrap;background:rgba(233,196,106,.10);border:1px solid rgba(233,196,106,.28);color:#f2e3b6;font-family:Cairo,Tajawal,system-ui,sans-serif;font-size:13px;padding:9px 14px;border-radius:12px;margin:12px auto;max-width:720px;direction:rtl;line-height:1.7}",
    ".mzk-count b{color:#ffdf83}",
    ".mzk-count span{color:#c8d2df}",
    ".mzk-count.mzk-count-out{background:rgba(255,120,120,.10);border-color:rgba(255,120,120,.30)}",
    ".mzk-count.mzk-count-out b{color:#ff9b9b}",
    ".mzk-sum-flag{display:inline-flex;align-items:center;vertical-align:-2px;margin-inline-start:5px;color:#e9c46a;text-decoration:none}",
    "a.mzk-sum-locked{position:relative}"
  ].join("");

  var ICON = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#e9c46a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2.5"></rect><path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11"></path></svg>';

  var cssDone = false;
  function injectCss() {
    if (cssDone) return;
    cssDone = true;
    var style = document.createElement("style");
    style.id = "mzk-sum-style";
    style.textContent = CSS;
    (document.head || root).appendChild(style);
  }

  /* ---------- العد التنازلي لمدة الاشتراك ---------- */
  var END_PREFIX = "mzk.end.";
  function rememberEnd(scope, endsAt) {
    try { if (endsAt) localStorage.setItem(END_PREFIX + scope, String(endsAt)); } catch (e) {}
  }
  function storedEnd(scope) {
    try { return localStorage.getItem(END_PREFIX + scope) || null; } catch (e) { return null; }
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
    injectCss();
    var el = document.getElementById("mzk-count");
    if (!el) {
      el = document.createElement("div");
      el.id = "mzk-count";
      var anchor = document.querySelector("header") || document.querySelector(".topbar") || (document.body ? document.body.firstElementChild : null);
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(el, anchor.nextSibling);
      else (document.body || root).appendChild(el);
    }
    el.className = "mzk-count" + (d <= 0 ? " mzk-count-out" : "");
    el.innerHTML = d > 0
      ? "<b>" + esc(label) + " مفتوحة</b><span>· فاضل " + ar(d) + " يوم في الاشتراك</span>"
      : "<b>الاشتراك خلص</b><span>· جدد الشهر من صفحة المختصرات</span>";
  }

  function statusText(st) {
    if (st === "new") return "طلبك وصل وبيتراجع. المختصرات هتفتح على حسابك أول ما الدفع يتأكد.";
    if (st === "approved") return "طلبك اتقبل والمختصرات اتفتحت على حسابك. حدّث الصفحة.";
    if (st === "rejected") return "الطلب ده اترفض.";
    return "";
  }

  /* ---------- كارت الدفع ---------- */
  function buildCard(subject, info, session, opts) {
    opts = opts || {};
    injectCss();
    var scope = scopeOf(subject);
    var label = labelOf(subject);

    var req = info && info.request;
    var price = info && info.price != null ? info.price : FALLBACK_PRICE;
    var days = info && info.days != null ? info.days : FALLBACK_DAYS;
    var months = Math.max(1, Math.round(days / 30));
    var period = months <= 1 ? "شهر" : ar(months) + " شهر";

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
        '<br><span style="color:#9fb0c4;font-size:12.5px">' + esc(label) +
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
    var leftDays = daysLeft(opts.endsAt);
    if (leftDays !== null && leftDays <= 0) {
      expiredNote = '<div class="mzk-status"><b>اشتراكك انتهى</b><br>خلص يوم ' + esc(endDateText(opts.endsAt)) +
        '. جدد الشهر من هنا وافتح ' + esc(label) + ' تاني.</div>';
    }

    var wrap = document.createElement("div");
    wrap.className = "mzk-lock" + (opts.modal ? " mzk-modal" : "");
    wrap.innerHTML = '<div class="mzk-lock-card">' +
      (opts.modal ? '<button class="mzk-close" type="button" aria-label="إغلاق">✕</button>' : "") +
      '<div class="mzk-lock-ico">' + ICON + "</div>" +
      "<h1>افتح " + esc(label) + "</h1>" +
      '<p class="mzk-sub">' + esc(label) + ' مدفوعة · الاشتراك ' + period + '. حوّل المبلغ على الرقم اللي تحت، وبعدها ابعت الطلب مع صورة التحويل.</p>' +
      '<div class="mzk-price"><span class="mzk-chip">' + esc(label) + ": " + ar(price) + " جنيه · " + period + "</span></div>" +
      '<div class="mzk-pay">' + payRows + "</div>" +
      (info && info.note ? '<p class="mzk-note">' + esc(info.note) + "</p>" : "") +
      expiredNote +
      statusBox +
      (formOpen ?
        '<div class="mzk-field"><label for="mzk-sum-sender">الرقم اللي حوّلت منه</label>' +
        '<input class="mzk-in" id="mzk-sum-sender" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" autocomplete="off"></div>' +
        '<div class="mzk-field"><label for="mzk-sum-proof">صورة تأكيد التحويل</label>' +
        '<input class="mzk-file" id="mzk-sum-proof" type="file" accept="image/*"></div>' +
        '<button class="mzk-btn" id="mzk-sum-pay" type="button">ادفع الطلب</button>' +
        '<div class="mzk-msg" id="mzk-sum-msg"></div>'
        : '<div class="mzk-msg" id="mzk-sum-msg"></div>') +
      '<div class="mzk-support">لو المختصرات ماتفتحتش خلال ٢٤ ساعة كلم الدعم على ' +
      '<a href="' + WA + '" target="_blank" rel="noopener">واتساب</a></div>' +
      '<div class="mzk-alt"><button type="button" id="mzk-sum-code-toggle">عندك كود اشتراك؟ اكتبه من هنا</button></div>' +
      '<div class="mzk-code" id="mzk-sum-code-box">' +
      '<div class="mzk-field"><label for="mzk-sum-code">كود الاشتراك</label>' +
      '<input class="mzk-in" id="mzk-sum-code" type="text" dir="ltr" maxlength="24" placeholder="اكتب الكود" autocomplete="off"></div>' +
      '<button class="mzk-btn" id="mzk-sum-code-btn" type="button" style="background:#2a3342;color:#e8eef7">تأكيد الكود</button>' +
      '<div class="mzk-msg" id="mzk-sum-code-msg"></div></div>' +
      "</div>";

    var msg = wrap.querySelector("#mzk-sum-msg");
    function say(text, ok) {
      if (!msg) return;
      msg.textContent = text || "";
      msg.style.color = ok ? "#7ee2b8" : "#ff9b9b";
    }

    var payBtn = wrap.querySelector("#mzk-sum-pay");
    if (payBtn && opts.preview) {
      payBtn.addEventListener("click", function () { say("دي معاينة تصميم بس — الدفع الحقيقي بعد النشر.", true); });
    } else if (payBtn) {
      payBtn.addEventListener("click", function () {
        var sender = (wrap.querySelector("#mzk-sum-sender").value || "").trim();
        var fileInput = wrap.querySelector("#mzk-sum-proof");
        var file = fileInput && fileInput.files && fileInput.files[0];
        if (sender.replace(/\D/g, "").length < 8) { say("اكتب الرقم اللي حوّلت منه صح."); return; }
        if (!file) { say("ارفع صورة تأكيد التحويل."); return; }
        if (file.size > 6 * 1024 * 1024) { say("الصورة كبيرة أوي. خليها أقل من ٦ ميجا."); return; }

        payBtn.disabled = true;
        say("بنرفع الصورة…", true);
        var s = readSession();
        if (!s) { location.href = "auth.html"; return; }
        uploadProof(s.access_token, file, scope).then(function (up) {
          if (!up.ok) { payBtn.disabled = false; say("مش قادر أرفع الصورة. جرّب تاني."); return; }
          say("بنبعت الطلب…", true);
          return call("/rest/v1/rpc/submit_payment_request", s.access_token, {
            p_scope: scope, p_sender: sender, p_path: up.path, p_bundle: false
          }).then(function (res) {
            payBtn.disabled = false;
            if (!res) { say("مش قادر أوصل للسيرفر. جرّب تاني."); return; }
            if (res.status === 401) { location.href = "auth.html"; return; }
            var d = res.data || {};
            if (res.ok && d.ok) {
              say("تمام ✓ طلبك وصل. المختصرات هتفتح أول ما الدفع يتأكد.", true);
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

    var toggle = wrap.querySelector("#mzk-sum-code-toggle");
    var codeBox = wrap.querySelector("#mzk-sum-code-box");
    if (toggle && codeBox) {
      toggle.addEventListener("click", function () { codeBox.classList.toggle("on"); });
      var codeMsg = wrap.querySelector("#mzk-sum-code-msg");
      function sayCode(text, ok) {
        codeMsg.textContent = text || "";
        codeMsg.style.color = ok ? "#7ee2b8" : "#ff9b9b";
      }
      var codeBtn = wrap.querySelector("#mzk-sum-code-btn");
      var input = wrap.querySelector("#mzk-sum-code");
      function submitCode() {
        var code = (input.value || "").trim();
        if (!code) { sayCode("اكتب الكود الأول."); return; }
        if (opts.preview) { sayCode("دي معاينة تصميم بس — الأكواد الحقيقية بعد النشر.", true); return; }
        var s = readSession();
        if (!s) { location.href = "auth.html"; return; }
        codeBtn.disabled = true;
        sayCode("بنراجع الكود…", true);
        call("/rest/v1/rpc/redeem_access_code", s.access_token, { p_code: code }).then(function (res) {
          codeBtn.disabled = false;
          if (!res) { sayCode("مش قادر أوصل للسيرفر. جرّب تاني."); return; }
          if (res.status === 401) { location.href = "auth.html"; return; }
          var d = res.data || {};
          if (res.ok && d.ok) { sayCode("تمام ✓ المختصرات اتفتحت. بنحمّل الصفحة…", true); setTimeout(function () { location.reload(); }, 700); return; }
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

    if (opts.modal) {
      var closeBtn = wrap.querySelector(".mzk-close");
      var close = function () {
        wrap.remove();
        if (opts.onClose) opts.onClose();
      };
      if (closeBtn) closeBtn.addEventListener("click", close);
      wrap.addEventListener("click", function (ev) { if (ev.target === wrap) close(); });
      document.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && document.body.contains(wrap)) close();
      });
    }

    return wrap;
  }

  function openModal(subject, info, session, opts) {
    var old = document.getElementById("mzk-sum-modal");
    if (old) old.remove();
    var el = buildCard(subject, info, session, { modal: true, preview: opts && opts.preview });
    el.id = "mzk-sum-modal";
    (document.body || root).appendChild(el);
    return el;
  }

  /* ---------- حالة الفتح لمادة معينة ---------- */
  var cache = {};
  function accessState(subject) {
    if (PREVIEW) {
      /* معاينة التصميم: بنقفل دايمًا، بس بنجيب أرقام الدفع والسعر الحقيقيين */
      var s0 = readSession();
      if (!s0) return Promise.resolve({ locked: true, info: null, preview: true });
      return call("/rest/v1/rpc/get_bank_payment_info", s0.access_token, { p_scope: scopeOf(subject) }).then(function (info) {
        return { locked: true, info: (info && info.ok && info.data) ? info.data : null, preview: true };
      }, function () { return { locked: true, info: null, preview: true }; });
    }
    if (cache[subject]) return cache[subject];
    var s = readSession();
    if (!s) return Promise.resolve({ locked: false, noSession: true });
    var scope = scopeOf(subject);
    cache[subject] = call("/rest/v1/rpc/my_access", s.access_token, { p_scope: scope }).then(function (res) {
      if (!res || res.status === 401) return { locked: false };
      var d = res.data || {};
      var endsAt = d.ends_at || null;
      if (endsAt) rememberEnd(scope, endsAt);
      var known = endsAt || storedEnd(scope);
      if (d.paid === false || d.active === true) return { locked: false, endsAt: known };
      return call("/rest/v1/rpc/get_bank_payment_info", s.access_token, { p_scope: scope }).then(function (info) {
        return { locked: true, info: (info && info.ok && info.data) ? info.data : null, endsAt: known };
      }, function () {
        return { locked: true, info: null, endsAt: known };
      });
    }, function () { return { locked: false }; });
    return cache[subject];
  }

  /* ---------- وضع الصفحة ---------- */
  var hidden = false;
  function hideNow() {
    if (mode === "button" || hidden) return;
    hidden = true;
    root.className = (root.className ? root.className + " " : "") + "mzk-sum-lock";
  }
  hideNow();

  function runPage() {
    var released = false;
    function reveal() {
      if (released) return;
      released = true;
      try { root.className = root.className.replace(/\bmzk-sum-lock\b/g, "").trim(); } catch (e) {}
    }
    /* شبكة أمان: لو الرد اتأخر أوي الصفحة تفتح بدل ما تفضل سودة */
    setTimeout(reveal, 15000);

    var subject = subjectOf(page);
    if (!subject) { reveal(); return; }   /* صفحة مش معروفة؟ منقفلهاش */

    accessState(subject).then(function (st) {
      if (!st.locked) { reveal(); if (st.endsAt) showCountdown(st.endsAt, labelOf(subject)); return; }
      injectCss();
      var mount = function () {
        var el = buildCard(subject, st.info, readSession(), { preview: !!st.preview, endsAt: st.endsAt });
        (document.body || root).appendChild(el);
        reveal();  /* الأوفرلاي نفسه هو اللي ظاهر */
      };
      if (document.body) mount();
      else document.addEventListener("DOMContentLoaded", mount);
    }, function () { reveal(); });
  }

  /* ---------- وضع زر المختصر ---------- */
  function summaryLinks() {
    var all = document.querySelectorAll("a[href]");
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var a = all[i];
      var h = (a.getAttribute("href") || "").split("?")[0].split("#")[0].toLowerCase();
      if (/-summary\.html$/.test(h) || /(^|\/)summary\.html$/.test(h) || /-summaries\.html$/.test(h)) {
        var sub = subjectOf(h);
        if (sub) out.push({ a: a, subject: sub });
      }
    }
    return out;
  }

  function runButtons() {
    var links = summaryLinks();
    if (!links.length) return;
    var subjects = [];
    links.forEach(function (l) { if (subjects.indexOf(l.subject) < 0) subjects.push(l.subject); });
    subjects.forEach(function (subject) {
      accessState(subject).then(function (st) {
        if (!st.locked) return;
        injectCss();
        links.forEach(function (l) {
          if (l.subject !== subject) return;
          var a = l.a;
          if (a.getAttribute("data-mzk-sum") === "1") return;
          a.setAttribute("data-mzk-sum", "1");
          a.classList.add("mzk-sum-locked");
          a.setAttribute("title", labelOf(subject) + " مدفوعة — اضغط للدفع");
          var flag = document.createElement("span");
          flag.className = "mzk-sum-flag";
          flag.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10.5" width="16" height="9.5" rx="2.5"></rect><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path></svg>';
          a.appendChild(flag);
          a.addEventListener("click", function (ev) {
            ev.preventDefault();
            openModal(subject, st.info, readSession(), { preview: !!st.preview });
          });
        });
      }, function () {});
    });
    if (PREVIEW && /[?&]lockmodal=1/.test(location.search) && subjects.length) {
      accessState(subjects[0]).then(function (st) {
        openModal(subjects[0], st.info, readSession(), { preview: true });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      if (mode === "button") runButtons(); else runPage();
    });
  } else {
    if (mode === "button") runButtons(); else runPage();
  }
})();
