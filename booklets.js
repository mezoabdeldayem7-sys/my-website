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
  var access = { logged: false, admin: false, bundle: false, bundle_ends_at: null, scopes: {}, grade: null, free: false, bundle_price: 150, vodafone: "", instapay: "", note: "" };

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

  function gradeCodeOf(b) {
    var g = (b && b.grade) || "";
    if (g.indexOf("أولى") >= 0) return "g1";
    if (g.indexOf("تانية") >= 0) return "g2";
    if (g.indexOf("تالتة") >= 0) return "g3";
    return "";
  }
  function otherGrade(b) {
    return !!(access.grade && gradeCodeOf(b) && gradeCodeOf(b) !== access.grade);
  }

  function entitled(id) {
    var bb = booklets.filter(function (x) { return x.id === id; })[0];
    if (!access.admin && otherGrade(bb)) return false;
    if (access.admin || access.free || access.bundle) return true;
    return !!(access.scopes && access.scopes[scopeOf(id)]);
  }
  function endsFor(id) {
    if (access.bundle) return access.bundle_ends_at;
    return (access.scopes && access.scopes[scopeOf(id)]) || null;
  }

  /* ---------- الرسم ---------- */
  function visible() {
    /* الأدمن بيشوف كل الملازم في أي صفحة: مفيش فلتر صف ولا شعبة */
    if (access.admin) return booklets.slice();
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
    if (access.free) { box.hidden = true; box.style.display = "none"; payNote(false); return; }   /* الملازم مجانية: مفيش كارت باقة */
    payNote(true);
    var ready = visible().filter(function (b) { return b.status !== "soon"; });
    if (!ready.length) { box.hidden = true; box.style.display = "none"; return; }
    box.hidden = false; box.style.display = "";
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
    var wrong = !access.admin && otherGrade(b);
    var open = entitled(b.id);
    var d = open ? daysLeft(endsFor(b.id)) : null;
    var chips = '<span class="chip">' + esc(b.subject || "") + "</span>" +
      (b.pages ? '<span class="chip">' + ar(b.pages) + " صفحة</span>" : "") +
      (access.free && !wrong ? '<span class="chip open">مجانية</span>'
        : (open ? '<span class="chip open">' + (d !== null && d > 0 ? "مفتوحة · فاضل " + ar(d) + " يوم" : "مفتوحة") + "</span>" : ""));
    var cov = b.cover_url
      ? '<img src="' + esc(b.cover_url) + '" alt="' + esc(b.title) + '" loading="lazy">'
      : '<div class="covph">مذكرة</div>';
    return '<article class="card">' +
      '<div class="cov">' + cov + "</div>" +
      '<div class="bd">' +
      "<h3>" + esc(b.title) + "</h3>" +
      '<div class="chips">' + chips + "</div>" +
      (access.free ? "" : '<div class="price-line">' + ar(b.price_egp || 20) + " جنيه · داخلة في باقة الـ" + ar(access.bundle_price || 150) + "</div>") +
      '<div class="foot">' +
      (wrong
        ? '<span class="chip" style="opacity:.9">مش لصفك</span>'
        : (open
          ? '<button class="btn primary" type="button" data-open="' + esc(b.id) + '">افتح الملزمة</button>'
          : '<button class="btn primary" type="button" data-pay="' + esc(b.id) + '">افتحها بـ' + ar(b.price_egp || 20) + " جنيه</button>")) +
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
        if (!access.admin && otherGrade(b)) alert("الملزمة دي مش لصفك. ملازم كل صف لوحدها — ارجع لصفحة ملازم صفك.");
      else alert("مش قادر أفتح الملزمة دلوقتي. حدّث الصفحة وجرّب تاني، ولو المشكلة مستمرة كلّمنا على واتساب.");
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
          else if (err === "no_grade") say("الباقة دي بتفتح ملازم صفك. صفك مش متسجل عندنا — كلّم الإدارة تحدد صفك الأول.");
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
      access = { logged: false, admin: false, bundle: false, bundle_ends_at: null, scopes: {}, grade: null, free: false, bundle_price: 150, vodafone: "", instapay: "", note: "" };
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
        access.free = !!d.free;
      access.grade = d.grade || null;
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

  function adminAllLink() {
    if (!access.admin) return;
    var bar = document.querySelector(".top-in");
    if (!bar || bar.querySelector("[data-all-link]")) return;
    var a = document.createElement("a");
    a.className = "back";
    a.href = "booklets-all.html";
    a.setAttribute("data-all-link", "1");
    a.textContent = "كل الصفوف";
    var box = bar.querySelector("span[style]") || bar;
    box.insertBefore(a, box.firstChild);
  }

  function blockedGrade() {
    if (!access.logged || access.admin) return false;
    var g = access.grade || "";
    return !(g === "g1" || g === "g2");
  }

  function payNote(show) {
    var n = document.querySelector(".note");
    if (n) n.style.display = show ? "" : "none";
  }

  function renderBlocked() {
    payNote(false);
    var box = document.getElementById("bundleBox");
    if (box) { box.hidden = true; box.style.display = "none"; }
    var tr = document.getElementById("tracks");
    if (tr) tr.hidden = true;
    var list = document.getElementById("list");
    if (!list) return;
    list.innerHTML = '<div class="empty" style="max-width:560px;margin:40px auto;padding:26px 22px;border:1px solid rgba(233,196,106,.35);border-radius:18px;line-height:2;text-align:center">' +
      '<div style="font-size:34px;margin-bottom:8px">📚</div>' +
      '<h2 style="margin:0 0 8px;font-size:20px;color:#e9c46a">الملازم لأولى وتانية ثانوي بس</h2>' +
      '<p style="margin:0;font-size:14px">الصفحة دي فيها ملازم أولى وتانية ثانوي، وصفك مش من ضمنهم. ارجع للرئيسية وكمّل من مواد صفك.</p>' +
      '<p style="margin-top:14px"><a href="index.html" style="display:inline-block;padding:10px 18px;border-radius:12px;background:#e9c46a;color:#141008;text-decoration:none;font-weight:bold">الرجوع للرئيسية</a></p>' +
      '</div>';
  }

  function renderAll() {
    adminAllLink();
    if (blockedGrade()) { renderBlocked(); return; }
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
