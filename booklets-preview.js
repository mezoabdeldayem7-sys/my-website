/* ==========================================================
 صفحة الملازم — مذكرة
 بتقرا الملازم من جدول booklets، وبتفتح الملزمة للطالب اللي
 دفعها (أو اللي عنده باقة كل الملازم)، وباقي الطلبة بتظهرلهم
 شاشة الدفع بنفس آلية بنوك الأسئلة: فودافون كاش + صورة التحويل.
 ========================================================== */
(function () {
  "use strict";

  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var STORE = "mzk.auth.v1";
  var WA = "https://wa.me/201098714097";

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
  function renderBundle() {
    var box = document.getElementById("bundleBox");
    if (!box) return;
    if (!booklets.length) { box.hidden = true; return; }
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

  var currentGrade = "all";

  function soonCard(b) {
    var chips = '<span class="chip">' + esc(b.subject || b.title || "") + "</span>" +
      (b.pages ? '<span class="chip">' + ar(b.pages) + " صفحة</span>" : "") +
      '<span class="chip soon">قريبًا</span>';
    var cov = b.cover_url
      ? '<img src="' + esc(b.cover_url) + '" alt="" loading="lazy">'
      : '<div class="covph">' + esc((b.subject || b.title || "").slice(0, 2)) + "</div>";
    return '<article class="card soon">' +
      '<div class="cov dim">' + cov + "</div>" +
      '<div class="bd">' +
      "<h3>" + esc(b.title || b.subject) + "</h3>" +
      '<div class="chips">' + chips + "</div>" +
      '<div class="soonmsg">انتظروا نزول منهج الترم التاني</div>' +
      "</div></article>";
  }

  function cardHtml(b) {
    if (b.status === "soon") return soonCard(b);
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
      '<div class="foot">' +
      (open
        ? '<button class="btn primary" type="button" data-open="' + esc(b.id) + '">افتح الملزمة</button>'
        : '<span class="price-tag">' + ar(b.price_egp || 20) + " جنيه</span>" +
          '<button class="btn primary" type="button" data-pay="' + esc(b.id) + '">افتحها</button>') +
      "</div></div></article>";
  }

  function bindCards(root) {
    root.querySelectorAll("[data-open]").forEach(function (btn) {
      btn.addEventListener("click", function () { openBooklet(btn.getAttribute("data-open"), btn); });
    });
    root.querySelectorAll("[data-pay]").forEach(function (btn) {
      btn.addEventListener("click", function () { openPay(btn.getAttribute("data-pay"), false); });
    });
  }

  function gradeOf(b) { return (b.grade || "").trim() || "بدون صف"; }

  function gradesOf() {
    var seen = {}, out = [];
    booklets.forEach(function (b) {
      var g = gradeOf(b);
      if (!seen[g]) { seen[g] = true; out.push(g); }
    });
    return out;
  }

  function renderGrades() {
    var box = document.getElementById("grades");
    if (!box) return;
    var list = gradesOf();
    if (list.length < 2) { box.hidden = true; box.innerHTML = ""; return; }
    if (currentGrade !== "all" && list.indexOf(currentGrade) < 0) currentGrade = "all";
    box.hidden = false;
    var items = [{ key: "all", label: "كل الصفوف" }].concat(list.map(function (g) { return { key: g, label: g }; }));
    box.innerHTML = items.map(function (it) {
      return '<button class="gbtn' + (currentGrade === it.key ? " on" : "") + '" type="button" data-grade="' + esc(it.key) + '">' + esc(it.label) + "</button>";
    }).join("");
    box.querySelectorAll("[data-grade]").forEach(function (b) {
      b.addEventListener("click", function () {
        currentGrade = b.getAttribute("data-grade");
        renderGrades();
        renderGrid();
      });
    });
  }

  function gridBlock(items) {
    return '<div class="grid">' + items.map(cardHtml).join("") + "</div>";
  }

  function renderGrid() {
    var list = document.getElementById("list");
    if (!list) return;
    if (!booklets.length) {
      list.innerHTML = '<div class="empty">لسه مفيش ملازم على الموقع. أول ملزمة هتنزل هنا أول ما تخلص.</div>';
      return;
    }
    var grades = gradesOf().filter(function (g) { return currentGrade === "all" || g === currentGrade; });

    list.innerHTML = grades.map(function (g) {
      var items = booklets.filter(function (b) { return gradeOf(b) === g; });
      var ready = items.filter(function (b) { return b.status !== "soon"; }).length;
      var head = '<h2 class="ghead">' + esc(g) +
        ' <span>' + (ready ? ar(ready) + " ملزمة متاحة" : "قريبًا") + "</span></h2>";
      var tracks = [];
      items.forEach(function (b) {
        var t = (b.track || "").trim();
        if (t && tracks.indexOf(t) < 0) tracks.push(t);
      });
      if (tracks.length < 2) return head + gridBlock(items);
      return head + tracks.map(function (t) {
        var sub = items.filter(function (b) { return (b.track || "").trim() === t; });
        return '<h3 class="thead">' + esc(t) + "</h3>" + gridBlock(sub);
      }).join("");
    }).join("");
    bindCards(list);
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
    /* الملازم بتتقرا من booklets.json — إضافة ملزمة جديدة = سطر واحد في الملف ده، من غير أي تعديل في الصفحة */
    return fetch("booklets.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (rows) {
        booklets = (Array.isArray(rows) ? rows : []).filter(function (b) { return b && b.id && b.title; })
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
    renderBundle();
    renderGrades();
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

/* ---- بيانات عرض تجريبي للتصميم فقط (ملف preview مؤقت) ---- */
(function(){
  if (location.search.indexOf("demo") < 0) return;
  var soon1 = ["القرآن الكريم","التفسير وعلوم القرآن","الحديث وعلومه","التوحيد والمنطق","النحو","الأدب وفنون الكتابة","التاريخ المصري","الفلسفة والمنطق"];
  var base = [
    {id:"fiqh-hanafi-sec1",title:"ملزمة ليلة الامتحان — الفقه الحنفي",subject:"الفقه الحنفي",grade:"أولى ثانوي أزهر",pages:15,price:20,status:"ok"},
    {id:"islamic-culture-sec1",title:"ملزمة ليلة الامتحان — الثقافة الإسلامية",subject:"الثقافة الإسلامية",grade:"أولى ثانوي أزهر",pages:29,price:20,status:"ok"},
    {id:"english-sec1",title:"ملزمة ليلة الامتحان — English",subject:"English",grade:"أولى ثانوي أزهر",pages:12,price:20,status:"ok"},
    {id:"sarf-sec1",title:"ملزمة ليلة الامتحان — الصرف",subject:"الصرف",grade:"أولى ثانوي أزهر",pages:23,price:20,status:"ok"},
    {id:"balagha-sec1",title:"ملزمة ليلة الامتحان — البلاغة",subject:"البلاغة",grade:"أولى ثانوي أزهر",pages:21,price:20,status:"ok"},
    {id:"science-sec1",title:"ملزمة ليلة الامتحان — العلوم المتكاملة",subject:"العلوم المتكاملة",grade:"أولى ثانوي أزهر",pages:20,price:20,status:"ok"},
    {id:"math-sec1",title:"ملزمة ليلة الامتحان — الرياضيات: الجبر وحساب المثلثات",subject:"الرياضيات",grade:"أولى ثانوي أزهر",pages:17,price:20,status:"ok"}
  ];
  soon1.forEach(function(s){ base.push({id:"soon-"+s,title:"ملزمة ليلة الامتحان — "+s,subject:s,grade:"أولى ثانوي أزهر",status:"soon"}); });
  base.push({id:"fiqh-hanafi-sec2",title:"ملزمة ليلة الامتحان — الفقه الحنفي",subject:"الفقه الحنفي",grade:"تانية ثانوي أزهر",track:"مشترك",pages:25,price:20,status:"ok"});
  ["الحديث وعلومه","التوحيد","القرآن الكريم","التفسير"].forEach(function(s){ base.push({id:"s2-"+s,title:"ملزمة ليلة الامتحان — "+s,subject:s,grade:"تانية ثانوي أزهر",track:"مشترك",status:"soon"}); });
  ["الرياضيات","الفيزياء","الكيمياء","الأحياء"].forEach(function(s){ base.push({id:"s2s-"+s,title:"ملزمة ليلة الامتحان — "+s,subject:s,grade:"تانية ثانوي أزهر",track:"علمي",status:"soon"}); });
  ["الجغرافيا","الإحصاء","علم النفس"].forEach(function(s){ base.push({id:"s2a-"+s,title:"ملزمة ليلة الامتحان — "+s,subject:s,grade:"تانية ثانوي أزهر",track:"أدبي",status:"soon"}); });
  var rf = window.fetch;
  window.fetch = function(u, o){
    if (String(u).indexOf("booklets.json") >= 0) {
      return Promise.resolve(new Response(JSON.stringify(base), {headers:{"Content-Type":"application/json"}}));
    }
    return rf.apply(window, arguments);
  };
})();
