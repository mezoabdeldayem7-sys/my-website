/* ==========================================================
 صفحة الملازم — مذكرة
 صفحة لكل صف: أولى ثانوي / تانية ثانوي (وتانية فيها شعبة علمي وأدبي).
 الملازم بتتقرا من booklets.json: إضافة ملزمة جديدة = سطر واحد في
 الملف ده، من غير أي تعديل في الصفحة. والمادة اللي لسه منهجها مش
 نازل بتتكتب بنفس السطر مع "status": "soon".
 ========================================================== */
(function () {
  "use strict";

  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var STORE = "mzk.auth.v1";
  var WA = "https://wa.me/201098714097";

  var PAGE_GRADE = (document.body && document.body.getAttribute("data-grade")) || "";
  var PAGE_TRACKS = ((document.body && document.body.getAttribute("data-tracks")) || "")
    .split(",").map(function (t) { return t.trim(); }).filter(Boolean);
  var currentTrack = PAGE_TRACKS[0] || "";

  var booklets = [];
  var access = { logged: false, admin: false, bundle: false, bundle_ends_at: null, scopes: {}, bundle_price: 150, vodafone: "", instapay: "", note: "" };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function ar(n) {
    return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[+d]; });
  }
  function daysLeft(iso) {
    if (!iso) return null;
    var ms = new Date(iso).getTime() - Date.now();
    if (isNaN(ms)) return null;
    return Math.max(0, Math.ceil(ms / 86400000));
  }

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.access_token) return null;
      return s;
    } catch (e) { return null; }
  }

  function call(path, opts) {
    opts = opts || {};
    var headers = { apikey: SUPABASE_KEY };
    if (opts.token) headers.Authorization = "Bearer " + opts.token;
    if (opts.body) headers["Content-Type"] = "application/json";
    return fetch(SUPABASE_URL + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) {}
        return { ok: res.ok, status: res.status, data: data };
      });
    }, function () { return null; });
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

  function uploadProof(token, file, scope) {
    var uid = uidFromToken(token);
    if (!uid) return Promise.resolve({ ok: false, path: null });
    var ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    var safe = String(scope).replace(/[^a-z0-9-]/gi, "-");
    var path = uid + "/" + safe + "-" + Date.now() + "." + ext;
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

  function scopeOf(id) { return "booklet:" + id; }

  function entitled(id) {
    if (access.admin || access.bundle) return true;
    return !!(access.scopes && access.scopes[scopeOf(id)]);
  }
  function endsFor(id) {
    if (access.bundle) return access.bundle_ends_at;
    return (access.scopes && access.scopes[scopeOf(id)]) || null;
  }

  /* ---------- الرسم ---------- */
  function visible() {
    return booklets.filter(function (b) {
      if (PAGE_GRADE && (b.grade || "").trim() !== PAGE_GRADE) return false;
      if (PAGE_TRACKS.length) {
        var t = (b.track || "").trim();
        if (t) {
          var list = t.split(",").map(function (x) { return x.trim(); });
          if (list.indexOf(currentTrack) < 0) return false;   /* مادة شعبة تانية */
        }
      }
      return true;
    });
  }

  function renderBundle() {
    var box = document.getElementById("bundleBox");
    if (!box) return;
    var ready = visible().filter(function (b) { return b.status !== "soon"; });
    if (!ready.length) { box.hidden = true; return; }
    box.hidden = false;
    var p = document.getElementById("bundlePrice");
    if (p) p.textContent = ar(access.bundle_price || 150) + " جنيه";
    var btn = document.getElementById("bundleBtn");
    if (!btn) return;
    if (access.admin || access.bundle) {
      var d = daysLeft(access.bundle_ends_at);
      btn.textContent = access.admin ? "كل الملازم مفتوحة (أدمن)"
        : (d !== null && d > 0 ? "كل الملازم مفتوحة · فاضل " + ar(d) + " يوم" : "كل الملازم مفتوحة");
      btn.disabled = true;
      btn.className = "btn ghost";
    } else {
      btn.textContent = "افتح كل الملازم بـ" + ar(access.bundle_price || 150) + " جنيه";
      btn.disabled = false;
      btn.className = "btn primary";
      btn.onclick = function () { openPay(null, true); };
    }
  }

  function renderTracks() {
    var box = document.getElementById("tracks");
    if (!box) return;
    if (!PAGE_TRACKS.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = PAGE_TRACKS.map(function (t) {
      return '<button class="tbtn' + (t === currentTrack ? " on" : "") + '" type="button" data-track="' + esc(t) + '">' + esc(t) + "</button>";
    }).join("");
    box.querySelectorAll("[data-track]").forEach(function (b) {
      b.addEventListener("click", function () {
        currentTrack = b.getAttribute("data-track");
        renderTracks();
        renderGrid();
        renderBundle();
      });
    });
  }

  function soonCard(b) {
    var chips = '<span class="chip">' + esc(b.subject || b.title || "") + "</span>" +
      (b.pages ? '<span class="chip">' + ar(b.pages) + " صفحة</span>" : "") +
      '<span class="chip soon">قريبًا</span>';
    var name = (b.subject || b.title || "").replace("ملزمة ليلة الامتحان — ", "");
    var cover =
      '<div class="gencov">' +
        '<div class="gc-ico"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#8a7440" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
          '<rect x="4" y="10" width="16" height="11" rx="2.5"></rect><path d="M8 10V7.5a4 4 0 0 1 8 0V10"></path><circle cx="12" cy="15.5" r="1.3"></circle>' +
        '</svg></div>' +
        '<div class="gc-mark">مذكرة</div>' +
        '<div class="gc-line"></div>' +
        '<div class="gc-sub">' + esc(name) + "</div>" +
        '<div class="gc-foot">ملزمة ليلة الامتحان</div>' +
      "</div>";
    return '<article class="card soon">' +
      '<div class="cov dim">' + cover + "</div>" +
      '<div class="bd">' +
      "<h3>" + esc(b.title || b.subject) + "</h3>" +
      '<div class="chips">' + chips + "</div>" +
      '<div class="soonmsg">قريبًا</div>' +
      "</div></article>";
  }

  function readyCard(b) {
    var open = entitled(b.id);
    var d = open ? daysLeft(endsFor(b.id)) : null;
    var chips = '<span class="chip">' + esc(b.subject || "") + "</span>" +
      (b.pages ? '<span class="chip">' + ar(b.pages) + " صفحة</span>" : "") +
      (open ? '<span class="chip open">' + (d !== null && d > 0 ? "مفتوحة · فاضل " + ar(d) + " يوم" : "مفتوحة") + "</span>" : "");
    var cov = b.cover_url
      ? '<img src="' + esc(b.cover_url) + '" alt="' + esc(b.title) + '" loading="lazy">'
      : '<div class="covph">مذكرة</div>';
    return '<article class="card">' +
      '<div class="cov">' + cov + "</div>" +
      '<div class="bd">' +
      "<h3>" + esc(b.title) + "</h3>" +
      '<div class="chips">' + chips + "</div>" +
      '<div class="price-line">' + ar(b.price_egp || 20) + " جنيه · داخلة في باقة الـ" + ar(access.bundle_price || 150) + "</div>" +
      '<div class="foot">' +
      (open
        ? '<button class="btn primary" type="button" data-open="' + esc(b.id) + '">افتح الملزمة</button>'
        : '<button class="btn primary" type="button" data-pay="' + esc(b.id) + '">افتحها بـ' + ar(b.price_egp || 20) + " جنيه</button>") +
      "</div></div></article>";
  }

  function renderGrid() {
    var list = document.getElementById("list");
    if (!list) return;
    var items = visible();
    if (!items.length) {
      list.innerHTML = '<div class="empty">ملازم الصف ده هتنزل هنا أول ما تخلص.</div>';
      return;
    }
    var groups = [];
    items.forEach(function (b) {
      var g = (b.group || "").trim();
      if (groups.indexOf(g) < 0) groups.push(g);
    });
    list.innerHTML = groups.map(function (g) {
      var sub = items.filter(function (b) { return (b.group || "").trim() === g; });
      var head = g ? '<h2 class="ghead">' + esc(g) + "</h2>" : "";
      return head + '<div class="grid">' + sub.map(function (b) {
        return b.status === "soon" ? soonCard(b) : readyCard(b);
      }).join("") + "</div>";
    }).join("");
    list.querySelectorAll("[data-open]").forEach(function (btn) {
      btn.addEventListener("click", function () { openBooklet(btn.getAttribute("data-open"), btn); });
    });
    list.querySelectorAll("[data-pay]").forEach(function (btn) {
      btn.addEventListener("click", function () { openPay(btn.getAttribute("data-pay"), false); });
    });
  }

  /* ---------- فتح الملزمة ---------- */
  function openBooklet(id, btn) {
    var s = readSession();
    if (!s) { location.href = "auth.html"; return; }
    var b = booklets.filter(function (x) { return x.id === id; })[0];
    if (!b || !b.file_path) { alert("الملزمة دي مش مرفوعة لسه. كلّمنا على واتساب."); return; }
    var old = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "بنحضّر الملف…"; }
    var path = "/storage/v1/object/sign/booklets/" + b.file_path.split("/").map(encodeURIComponent).join("/");
    call(path, { method: "POST", token: s.access_token, body: { expiresIn: 3600 } }).then(function (res) {
      if (btn) { btn.disabled = false; btn.textContent = old; }
      if (!res || !res.ok || !res.data || !res.data.signedURL) {
        alert("مش قادر أفتح الملزمة دلوقتي. حدّث الصفحة وجرّب تاني، ولو المشكلة مستمرة كلّمنا على واتساب.");
        return;
      }
      var url = SUPABASE_URL + "/storage/v1" + res.data.signedURL;
      var w = window.open(url, "_blank");
      if (!w) location.href = url;
    });
  }

  /* ---------- شاشة الدفع ---------- */
  var modal, sheet;
  function closeModal() {
    if (!modal) return;
    modal.classList.remove("on");
    modal.setAttribute("aria-hidden", "true");
  }

  function openPay(id, isBundle) {
    var s = readSession();
    if (!s) { location.href = "auth.html"; return; }
    var b = id ? booklets.filter(function (x) { return x.id === id; })[0] : null;
    var title = isBundle ? "كل الملازم" : (b ? b.title : "الملزمة");
    var price = isBundle ? (access.bundle_price || 150) : (b ? (b.price_egp || 20) : 20);

    var payRows = "";
    if (access.vodafone) {
      payRows += '<div class="pay-row"><span>فودافون كاش</span><span class="pay-num">' + esc(access.vodafone) +
        '</span><button class="copy" type="button" data-copy="' + esc(access.vodafone) + '">نسخ</button></div>';
    }
    if (access.instapay) {
      payRows += '<div class="pay-row"><span>إنستاباي</span><span class="pay-num">' + esc(access.instapay) +
        '</span><button class="copy" type="button" data-copy="' + esc(access.instapay) + '">نسخ</button></div>';
    }
    if (!payRows) payRows = '<div class="pay-row"><span>أرقام الدفع هتظهر هنا قريب. كلّم الدعم على واتساب.</span></div>';

    sheet.innerHTML =
      '<button class="close-x" type="button" id="sheet-x" aria-label="إغلاق">✕</button>' +
      "<h2>افتح " + esc(title) + "</h2>" +
      '<p class="sub">حوّل ' + ar(price) + " جنيه على الرقم اللي تحت، وبعدها ابعت الطلب مع صورة التحويل.</p>" +
      '<div class="pay">' + payRows + "</div>" +
      (access.note ? '<p class="sub">' + esc(access.note) + "</p>" : "") +
      '<div class="field"><label for="pay-sender">الرقم اللي حوّلت منه</label>' +
      '<input class="in" id="pay-sender" type="tel" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" autocomplete="off"></div>' +
      '<div class="field"><label for="pay-proof">صورة تأكيد التحويل</label>' +
      '<input class="file" id="pay-proof" type="file" accept="image/*"></div>' +
      '<button class="btn primary" id="pay-go" type="button" style="width:100%">ادفع الطلب</button>' +
      '<div class="msg" id="pay-msg"></div>' +
      '<div class="support">لو الملزمة ماتفتحتش خلال ٢٤ ساعة كلم الدعم على <a href="' + WA + '" target="_blank" rel="noopener">واتساب</a></div>';

    modal.classList.add("on");
    modal.setAttribute("aria-hidden", "false");

    var msg = document.getElementById("pay-msg");
    function say(t, ok) { msg.textContent = t || ""; msg.style.color = ok ? "#7ee2b8" : "#ff9b9b"; }

    document.getElementById("sheet-x").addEventListener("click", closeModal);
    sheet.querySelectorAll("[data-copy]").forEach(function (el) {
      el.addEventListener("click", function () {
        var v = el.getAttribute("data-copy") || "";
        try {
          if (navigator.clipboard) navigator.clipboard.writeText(v);
          el.textContent = "اتنسخ";
          setTimeout(function () { el.textContent = "نسخ"; }, 1500);
        } catch (e) {}
      });
    });

    var go = document.getElementById("pay-go");
    go.addEventListener("click", function () {
      var sender = (document.getElementById("pay-sender").value || "").trim();
      var fi = document.getElementById("pay-proof");
      var file = fi && fi.files && fi.files[0];
      if (sender.replace(/\D/g, "").length < 8) { say("اكتب الرقم اللي حوّلت منه صح."); return; }
      if (!file) { say("ارفع صورة تأكيد التحويل."); return; }
      if (file.size > 6 * 1024 * 1024) { say("الصورة كبيرة أوي. خليها أقل من ٦ ميجا."); return; }

      var s2 = readSession();
      if (!s2) { location.href = "auth.html"; return; }
      go.disabled = true;
      say("بنرفع الصورة…", true);
      var scope = isBundle ? "booklets" : scopeOf(id);
      uploadProof(s2.access_token, file, scope).then(function (up) {
        if (!up.ok) { go.disabled = false; say("مش قادر أرفع الصورة. جرّب تاني."); return; }
        say("بنبعت الطلب…", true);
        return call("/rest/v1/rpc/submit_booklet_payment", {
          method: "POST", token: s2.access_token,
          body: { p_scope: isBundle ? null : scope, p_sender: sender, p_path: up.path, p_bundle: !!isBundle }
        }).then(function (res) {
          go.disabled = false;
          if (!res) { say("مش قادر أوصل للسيرفر. جرّب تاني."); return; }
          if (res.status === 401) { location.href = "auth.html"; return; }
          var d = res.data || {};
          if (res.ok && d.ok) {
            say("تمام ✓ طلبك وصل. الملزمة هتفتح على حسابك أول ما الدفع يتأكد.", true);
            setTimeout(function () { closeModal(); loadAccess().then(renderAll); }, 1600);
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

  /* ---------- التحميل ---------- */
  function loadAccess() {
    var s = readSession();
    if (!s) {
      access = { logged: false, admin: false, bundle: false, bundle_ends_at: null, scopes: {}, bundle_price: 150, vodafone: "", instapay: "", note: "" };
      return Promise.resolve(access);
    }
    return call("/rest/v1/rpc/my_booklets_access", { method: "POST", token: s.access_token, body: {} }).then(function (res) {
      var d = (res && res.ok && res.data) ? res.data : null;
      if (d) {
        access.logged = !!d.logged;
        access.admin = !!d.admin;
        access.bundle = !!d.bundle;
        access.bundle_ends_at = d.bundle_ends_at || null;
        access.scopes = d.scopes || {};
        if (d.bundle_price != null) access.bundle_price = d.bundle_price;
        access.vodafone = d.vodafone || access.vodafone;
        access.instapay = d.instapay || access.instapay;
        access.note = d.note || access.note;
      }
      return access;
    }, function () { return access; });
  }

  function loadBooklets() {
    /* الملازم بتتقرا من booklets.json — إضافة ملزمة جديدة = سطر واحد في الملف ده */
    return fetch("booklets.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (rows) {
        booklets = (Array.isArray(rows) ? rows : []).filter(function (b) { return b && b.id && (b.title || b.subject); })
          .map(function (b) {
            b.price_egp = b.price != null ? b.price : (b.price_egp != null ? b.price_egp : 20);
            b.file_path = b.storage || b.file_path || "";
            b.cover_url = b.cover || b.cover_url || "";
            return b;
          });
        return booklets;
      })
      .catch(function () { booklets = []; return booklets; });
  }

  function renderAll() {
    renderTracks();
    renderBundle();
    renderGrid();
  }

  document.addEventListener("DOMContentLoaded", function () {
    modal = document.getElementById("modal");
    sheet = document.getElementById("sheet");
    if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });
    Promise.all([loadAccess(), loadBooklets()]).then(renderAll, renderAll);
  });
})();

(function(){
  var DATA = [{"id": "fiqh-hanafi-sec1", "title": "ملزمة ليلة الامتحان — الفقه الحنفي", "subject": "الفقه الحنفي", "grade": "أولى ثانوي أزهر", "group": "شرعية", "pages": 15, "price": 20, "cover": "https://zfxxvxoysxfmpyywtwpv.supabase.co/storage/v1/object/public/ad-images/booklets/fiqh-hanafi-sec1.png", "storage": "fiqh-hanafi-sec1/booklet.pdf"}, {"id": "soon-s1-maliki", "title": "ملزمة ليلة الامتحان — الفقه المالكي", "subject": "الفقه المالكي", "grade": "أولى ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s1-shafii", "title": "ملزمة ليلة الامتحان — الفقه الشافعي", "subject": "الفقه الشافعي", "grade": "أولى ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s1-tafsir", "title": "ملزمة ليلة الامتحان — التفسير", "subject": "التفسير", "grade": "أولى ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s1-hadith", "title": "ملزمة ليلة الامتحان — الحديث وعلومه", "subject": "الحديث وعلومه", "grade": "أولى ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s1-tawheed", "title": "ملزمة ليلة الامتحان — التوحيد", "subject": "التوحيد", "grade": "أولى ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s1-mantiq", "title": "ملزمة ليلة الامتحان — المنطق", "subject": "المنطق", "grade": "أولى ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "islamic-culture-sec1", "title": "ملزمة ليلة الامتحان — الثقافة الإسلامية", "subject": "الثقافة الإسلامية", "grade": "أولى ثانوي أزهر", "group": "شرعية", "pages": 29, "price": 20, "cover": "https://zfxxvxoysxfmpyywtwpv.supabase.co/storage/v1/object/public/ad-images/booklets/islamic-culture-sec1.png", "storage": "islamic-culture-sec1/booklet.pdf"}, {"id": "soon-s1-nahw", "title": "ملزمة ليلة الامتحان — النحو", "subject": "النحو", "grade": "أولى ثانوي أزهر", "group": "عربية", "status": "soon"}, {"id": "sarf-sec1", "title": "ملزمة ليلة الامتحان — الصرف", "subject": "الصرف", "grade": "أولى ثانوي أزهر", "group": "عربية", "pages": 23, "price": 20, "cover": "https://zfxxvxoysxfmpyywtwpv.supabase.co/storage/v1/object/public/ad-images/booklets/sarf-sec1.png", "storage": "sarf-sec1/booklet.pdf"}, {"id": "balagha-sec1", "title": "ملزمة ليلة الامتحان — البلاغة", "subject": "البلاغة", "grade": "أولى ثانوي أزهر", "group": "عربية", "pages": 21, "price": 20, "cover": "https://zfxxvxoysxfmpyywtwpv.supabase.co/storage/v1/object/public/ad-images/booklets/balagha-sec1.png", "storage": "balagha-sec1/booklet.pdf"}, {"id": "soon-s1-adab", "title": "ملزمة ليلة الامتحان — الأدب والنصوص", "subject": "الأدب والنصوص", "grade": "أولى ثانوي أزهر", "group": "عربية", "status": "soon"}, {"id": "soon-s1-mutalaa", "title": "ملزمة ليلة الامتحان — المطالعة والإنشاء", "subject": "المطالعة والإنشاء", "grade": "أولى ثانوي أزهر", "group": "عربية", "status": "soon"}, {"id": "science-sec1", "title": "ملزمة ليلة الامتحان — العلوم المتكاملة", "subject": "العلوم المتكاملة", "grade": "أولى ثانوي أزهر", "group": "مواد عامة", "pages": 20, "price": 20, "cover": "https://zfxxvxoysxfmpyywtwpv.supabase.co/storage/v1/object/public/ad-images/booklets/science-sec1.png", "storage": "science-sec1/booklet.pdf"}, {"id": "math-sec1", "title": "ملزمة ليلة الامتحان — الرياضيات: الجبر وحساب المثلثات", "subject": "الرياضيات", "grade": "أولى ثانوي أزهر", "group": "مواد عامة", "pages": 17, "price": 20, "cover": "https://zfxxvxoysxfmpyywtwpv.supabase.co/storage/v1/object/public/ad-images/booklets/math-sec1.png", "storage": "math-sec1/booklet.pdf"}, {"id": "english-sec1", "title": "ملزمة ليلة الامتحان — English", "subject": "اللغة الإنجليزية", "grade": "أولى ثانوي أزهر", "group": "مواد عامة", "pages": 12, "price": 20, "cover": "https://zfxxvxoysxfmpyywtwpv.supabase.co/storage/v1/object/public/ad-images/booklets/english-sec1.png", "storage": "english-sec1/booklet.pdf"}, {"id": "soon-s1-french", "title": "ملزمة ليلة الامتحان — اللغة الفرنسية", "subject": "اللغة الفرنسية", "grade": "أولى ثانوي أزهر", "group": "مواد عامة", "status": "soon"}, {"id": "soon-s1-history", "title": "ملزمة ليلة الامتحان — التاريخ", "subject": "التاريخ", "grade": "أولى ثانوي أزهر", "group": "مواد عامة", "status": "soon"}, {"id": "soon-s1-programming", "title": "ملزمة ليلة الامتحان — البرمجة والذكاء الاصطناعي", "subject": "البرمجة والذكاء الاصطناعي", "grade": "أولى ثانوي أزهر", "group": "مواد عامة", "status": "soon"}, {"id": "fiqh-hanafi-sec2", "title": "ملزمة ليلة الامتحان — الفقه الحنفي", "subject": "الفقه الحنفي", "grade": "تانية ثانوي أزهر", "group": "شرعية", "pages": 25, "price": 20, "cover": "https://zfxxvxoysxfmpyywtwpv.supabase.co/storage/v1/object/public/ad-images/booklets/fiqh-hanafi-sec2.png", "storage": "fiqh-hanafi-sec2/booklet.pdf"}, {"id": "soon-s2-maliki", "title": "ملزمة ليلة الامتحان — الفقه المالكي", "subject": "الفقه المالكي", "grade": "تانية ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s2-shafii", "title": "ملزمة ليلة الامتحان — الفقه الشافعي", "subject": "الفقه الشافعي", "grade": "تانية ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s2-tafsir", "title": "ملزمة ليلة الامتحان — التفسير", "subject": "التفسير", "grade": "تانية ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s2-hadith", "title": "ملزمة ليلة الامتحان — الحديث", "subject": "الحديث", "grade": "تانية ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s2-tawheed", "title": "ملزمة ليلة الامتحان — التوحيد", "subject": "التوحيد", "grade": "تانية ثانوي أزهر", "group": "شرعية", "status": "soon"}, {"id": "soon-s2-mantiq", "title": "ملزمة ليلة الامتحان — المنطق", "subject": "المنطق", "grade": "تانية ثانوي أزهر", "group": "شرعية", "track": "أدبي", "status": "soon"}, {"id": "soon-s2-nahw", "title": "ملزمة ليلة الامتحان — النحو", "subject": "النحو", "grade": "تانية ثانوي أزهر", "group": "عربية", "status": "soon"}, {"id": "soon-s2-sarf", "title": "ملزمة ليلة الامتحان — الصرف", "subject": "الصرف", "grade": "تانية ثانوي أزهر", "group": "عربية", "status": "soon"}, {"id": "soon-s2-balagha", "title": "ملزمة ليلة الامتحان — البلاغة", "subject": "البلاغة", "grade": "تانية ثانوي أزهر", "group": "عربية", "status": "soon"}, {"id": "soon-s2-adab", "title": "ملزمة ليلة الامتحان — الأدب والنصوص", "subject": "الأدب والنصوص", "grade": "تانية ثانوي أزهر", "group": "عربية", "status": "soon"}, {"id": "soon-s2-mutalaa", "title": "ملزمة ليلة الامتحان — المطالعة", "subject": "المطالعة", "grade": "تانية ثانوي أزهر", "group": "عربية", "status": "soon"}, {"id": "soon-s2-arud", "title": "ملزمة ليلة الامتحان — العروض والقافية", "subject": "العروض والقافية", "grade": "تانية ثانوي أزهر", "group": "عربية", "track": "أدبي", "status": "soon"}, {"id": "soon-s2-physics", "title": "ملزمة ليلة الامتحان — الفيزياء", "subject": "الفيزياء", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "track": "علمي", "status": "soon"}, {"id": "soon-s2-chemistry", "title": "ملزمة ليلة الامتحان — الكيمياء", "subject": "الكيمياء", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "track": "علمي", "status": "soon"}, {"id": "soon-s2-puremath", "title": "ملزمة ليلة الامتحان — الرياضيات البحتة", "subject": "الرياضيات البحتة", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "track": "علمي", "status": "soon"}, {"id": "soon-s2-appliedmath", "title": "ملزمة ليلة الامتحان — تطبيقات الرياضيات", "subject": "تطبيقات الرياضيات", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "track": "علمي", "status": "soon"}, {"id": "soon-s2-english", "title": "ملزمة ليلة الامتحان — اللغة الإنجليزية", "subject": "اللغة الإنجليزية", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "status": "soon"}, {"id": "soon-s2-french", "title": "ملزمة ليلة الامتحان — اللغة الفرنسية", "subject": "اللغة الفرنسية", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "status": "soon"}, {"id": "soon-s2-history", "title": "ملزمة ليلة الامتحان — التاريخ", "subject": "التاريخ", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "status": "soon"}, {"id": "soon-s2-ict", "title": "ملزمة ليلة الامتحان — تكنولوجيا المعلومات والاتصالات", "subject": "تكنولوجيا المعلومات والاتصالات", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "track": "علمي", "status": "soon"}, {"id": "soon-s2-geo", "title": "ملزمة ليلة الامتحان — جغرافيا التنمية", "subject": "جغرافيا التنمية", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "track": "أدبي", "status": "soon"}, {"id": "soon-s2-psych", "title": "ملزمة ليلة الامتحان — علم النفس والاجتماع", "subject": "علم النفس والاجتماع", "grade": "تانية ثانوي أزهر", "group": "مواد عامة", "track": "أدبي", "status": "soon"}];
  var rf = window.fetch;
  window.fetch = function(u, o){
    if (String(u).indexOf("booklets.json") >= 0) {
      return Promise.resolve(new Response(JSON.stringify(DATA), {headers:{"Content-Type":"application/json"}}));
    }
    return rf.apply(window, arguments);
  };
})();
