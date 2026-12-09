/*!
 * interstitial.js — إعلان شاشة البداية (يظهر أول ما الموقع يفتح، ويتقفل بزر ×)
 *
 * القواعد:
 *  - يظهر مرة واحدة في الجلسة (sessionStorage)، وأول صفحة بس اللي يفتح فيها الموقع.
 *  - مبيظهرش لو الطالب بدأ يقرأ أو نزل في الصفحة، ومبيظهرش في admin.html
 *    ولا في أي صفحة عليها data-no-ads أو data-no-interstitial.
 *  - مبيظهرش غير لما يكون فيه إعلان فعلاً شغّال ومفعّل وفي تاريخ عرضه.
 *  - القفل: زر ×، أو الضغط على الخلفية، أو Esc. بيقفل فورًا.
 *  - مش بيعمل scroll للصفحة، ومش بيغيّر مكان حاجة، ومش بيلمس زرار الرجوع.
 *  - أي خطأ أو تعطيل في الشبكة = مفيش إعلان، ومفيش أي أثر على الصفحة.
 */
(function () {
  "use strict";

  if (window.SiteInterstitial) return;
  window.SiteInterstitial = true;

  var CFG = {
    rest: "https://zfxxvxoysxfmpyywtwpv.supabase.co/rest/v1/ads",
    key: "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp",
    timeout: 4000,
    delay: 700,          // يستنى الصفحة ترسم الأول
    scrollLimit: 60,     // لو الطالب نزل أكتر من كده قبل الظهور: مفيش إعلان
    placement: "interstitial",
    shownKey: "site-interstitial-shown",
    sessionKey: "site-session-first-page",
    debug: window.SITE_INTERSTITIAL_DEBUG === true
  };

  var shown = false;

  function warn() {
    if (!CFG.debug) return;
    try { console.warn.apply(console, ["[interstitial]"].concat([].slice.call(arguments))); } catch (e) {}
  }

  function pageFile() {
    var parts = (location.pathname || "/").split("/");
    return (parts[parts.length - 1] || "index.html").toLowerCase() || "index.html";
  }

  function blocked() {
    var file = pageFile();
    if (file === "admin.html" || file === "admin.htm") return true;
    if (document.documentElement.hasAttribute("data-no-ads")) return true;
    if (document.documentElement.hasAttribute("data-no-interstitial")) return true;
    if (document.body && (document.body.hasAttribute("data-no-ads") || document.body.hasAttribute("data-no-interstitial"))) return true;
    return false;
  }

  function store(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      sessionStorage.setItem(key, value);
      return value;
    } catch (e) {
      return null;
    }
  }

  // أول صفحة في الجلسة بس. لو الطالب جوّه الموقع أصلاً (داخل من صفحة تانية)
  // أو قفل الإعلان قبل كده، مفيش إعلان.
  function firstPageOfSession() {
    if (store(CFG.shownKey) === "1") return false;

    var first = store(CFG.sessionKey);
    if (!first) {
      store(CFG.sessionKey, pageFile() + "|" + Date.now());
      return true;
    }
    return false;
  }

  function boundary(value, endOfDay) {
    if (!value) return null;
    var raw = String(value).trim();
    if (!raw) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      var p = raw.split("-");
      return endOfDay
        ? new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 23, 59, 59, 999)
        : new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 0, 0, 0, 0);
    }
    var d = new Date(raw);
    return isNaN(d.getTime()) ? null : d;
  }

  function isLive(ad, now) {
    if (!ad || ad.active !== true) return false;
    if (String(ad.status || "") !== "published") return false;
    var start = boundary(ad.start_at, false);
    if (start && now < start) return false;
    var end = boundary(ad.end_at, true);
    if (end && now > end) return false;
    return true;
  }

  function safeHttps(url) {
    var v = url ? String(url).trim() : "";
    return /^https:\/\//i.test(v) ? v : "";
  }

  function track(kind, adId) {
    try {
      var api = window.SiteAnalytics;
      if (api && typeof api[kind] === "function") api[kind](adId);
    } catch (e) {}
  }

  /* ---------------- الشكل ---------------- */

  function addStyles() {
    if (document.getElementById("site-interstitial-styles")) return;

    var style = document.createElement("style");
    style.id = "site-interstitial-styles";
    style.textContent = [
      "#site-interstitial{",
      "  position:fixed;inset:0;z-index:100000;",
      "  display:flex;align-items:center;justify-content:center;",
      "  padding:16px;box-sizing:border-box;",
      "  background:rgba(4,6,10,.78);",
      "  -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);",
      "  direction:rtl;font-family:Arial,Tahoma,sans-serif;",
      "  animation:siteInterFade .18s ease both;",
      "}",
      "#site-interstitial .site-inter-card{",
      "  position:relative;width:100%;max-width:420px;max-height:82vh;overflow:auto;",
      "  background:var(--panel,#111824);color:var(--text,#f4f6fa);",
      "  border:1px solid rgba(233,196,106,.55);border-radius:20px;",
      "  box-shadow:0 24px 60px rgba(0,0,0,.55);",
      "  box-sizing:border-box;",
      "  animation:siteInterPop .2s ease both;",
      "}",
      "#site-interstitial .site-inter-media{background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}",
      "#site-interstitial .site-inter-media img{display:block;width:100%;max-height:38vh;object-fit:contain}",
      "#site-interstitial .site-inter-copy{padding:14px 18px 18px}",
      "#site-interstitial .site-inter-tag{",
      "  display:inline-block;margin:0 0 8px;padding:1px 10px;border-radius:999px;",
      "  font-size:11px;line-height:1.9;color:#f6e7bd;",
      "  background:rgba(233,196,106,.12);border:1px solid rgba(233,196,106,.4);",
      "}",
      "#site-interstitial h2{margin:0 0 6px;font-size:19px;line-height:1.5;color:var(--gold,#e9c46a);font-weight:800}",
      "#site-interstitial p{margin:0;font-size:14px;line-height:1.8;color:var(--muted,#aeb9c9)}",
      "#site-interstitial .site-inter-cta{",
      "  display:inline-flex;align-items:center;justify-content:center;gap:8px;",
      "  margin-top:14px;padding:11px 20px;border-radius:12px;font-weight:bold;font-size:14px;",
      "  background:linear-gradient(135deg,var(--gold,#e9c46a),#c89b3c);color:#141008;",
      "  text-decoration:none;border:1px solid transparent;",
      "}",
      "#site-interstitial .site-inter-close{",
      "  position:absolute;top:8px;left:8px;z-index:5;",
      "  width:44px;height:44px;padding:0;border-radius:50%;cursor:pointer;",
      "  display:flex;align-items:center;justify-content:center;",
      "  border:1px solid rgba(255,255,255,.5);background:rgba(8,11,17,.72);",
      "  color:#fff;font-size:24px;line-height:1;font-family:inherit;",
      "}",
      "#site-interstitial .site-inter-close:hover,#site-interstitial .site-inter-close:focus-visible{background:rgba(8,11,17,.95)}",
      "body.light-mode #site-interstitial{background:rgba(18,24,34,.5)}",
      "body.light-mode #site-interstitial .site-inter-card{background:#fff;border-color:rgba(167,124,30,.45);box-shadow:0 24px 60px rgba(20,28,40,.28)}",
      "body.light-mode #site-interstitial h2{color:#8d6914}",
      "body.light-mode #site-interstitial p{color:#586579}",
      "body.light-mode #site-interstitial .site-inter-tag{color:#7d5f16;background:rgba(167,124,30,.12);border-color:rgba(167,124,30,.42)}",
      "body.light-mode #site-interstitial .site-inter-media{background:#f1f3f7}",
      "@keyframes siteInterFade{from{opacity:0}to{opacity:1}}",
      "@keyframes siteInterPop{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}",
      "@media (max-width:480px){",
      "  #site-interstitial{padding:12px}",
      "  #site-interstitial .site-inter-card{max-width:100%;max-height:86vh}",
      "  #site-interstitial .site-inter-media img{max-height:30vh}",
      "  #site-interstitial h2{font-size:17px}",
      "  #site-interstitial p{font-size:13px}",
      "  #site-interstitial .site-inter-cta{width:100%;padding:13px 18px}",
      "}",
      "@media (prefers-reduced-motion:reduce){",
      "  #site-interstitial,#site-interstitial .site-inter-card{animation:none}",
      "}"
    ].join("\n");

    (document.head || document.documentElement).appendChild(style);
  }

  /* ---------------- القفل والفتح ---------------- */

  var lastFocus = null;

  function lockScroll() {
    try {
      var gap = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.overflow = "hidden";
      if (gap > 0) document.body.style.paddingLeft = gap + "px";
    } catch (e) {}
  }

  function unlockScroll() {
    try {
      document.documentElement.style.overflow = "";
      document.body.style.paddingLeft = "";
    } catch (e) {}
  }

  function close(box, adId) {
    if (!box) return;
    box.remove();
    unlockScroll();
    document.removeEventListener("keydown", onKey, true);
    try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) {}
    warn("closed", adId);
  }

  function onKey(event) {
    if (event.key === "Escape") {
      var box = document.getElementById("site-interstitial");
      if (box) {
        event.stopPropagation();
        close(box);
      }
    }
  }

  function render(ad) {
    if (shown) return;
    shown = true;
    store(CFG.shownKey, "1");

    addStyles();
    lastFocus = document.activeElement;

    var box = document.createElement("div");
    box.id = "site-interstitial";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "إعلان");

    var card = document.createElement("div");
    card.className = "site-inter-card";

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "site-inter-close";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "إغلاق الإعلان");
    closeBtn.title = "إغلاق";
    closeBtn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      close(box, ad.id);
    });
    card.appendChild(closeBtn);

    var image = safeHttps(ad.image_url);
    if (image) {
      var media = document.createElement("div");
      media.className = "site-inter-media";
      var img = document.createElement("img");
      img.src = image;
      img.alt = ad.title ? String(ad.title) : "إعلان";
      img.decoding = "async";
      img.addEventListener("error", function () { media.remove(); });
      media.appendChild(img);
      card.appendChild(media);
    }

    var copy = document.createElement("div");
    copy.className = "site-inter-copy";

    var tag = document.createElement("span");
    tag.className = "site-inter-tag";
    tag.textContent = "إعلان";
    copy.appendChild(tag);

    if (ad.title) {
      var title = document.createElement("h2");
      title.textContent = String(ad.title);
      copy.appendChild(title);
    }

    if (ad.description) {
      var desc = document.createElement("p");
      desc.textContent = String(ad.description);
      copy.appendChild(desc);
    }

    var href = safeHttps(ad.link_url);
    if (href) {
      var cta = document.createElement("a");
      cta.className = "site-inter-cta";
      cta.href = href;
      cta.target = "_blank";
      cta.rel = "noopener noreferrer";
      cta.textContent = "اعرف أكتر";
      cta.addEventListener("click", function () { track("click", ad.id); });
      copy.appendChild(cta);
    }

    card.appendChild(copy);
    box.appendChild(card);

    // الضغط على الخلفية بيقفل (مش على الكارت نفسه)
    box.addEventListener("click", function (event) {
      if (event.target === box) close(box, ad.id);
    });

    lockScroll();
    (document.body || document.documentElement).appendChild(box);
    document.addEventListener("keydown", onKey, true);

    try { closeBtn.focus({ preventScroll: true }); } catch (e) {}

    track("impression", ad.id);
  }

  /* ---------------- التشغيل ---------------- */

  function start() {
    if (blocked()) return;
    if (!firstPageOfSession()) return;
    if (!window.fetch) return;

    if ((window.scrollY || window.pageYOffset || 0) > CFG.scrollLimit) return;

    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, CFG.timeout);

    var url = CFG.rest +
      "?select=id,title,description,image_url,link_url,placement,status,active,start_at,end_at" +
      "&placement=eq." + encodeURIComponent(CFG.placement) +
      "&active=eq.true&status=eq.published";

    fetch(url, {
      method: "GET",
      headers: {
        apikey: CFG.key,
        Authorization: "Bearer " + CFG.key,
        Accept: "application/json"
      },
      credentials: "omit",
      cache: "no-store",
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    }).then(function (rows) {
      clearTimeout(timer);
      if (!Array.isArray(rows)) return;

      var now = new Date();
      var live = rows.filter(function (ad) { return isLive(ad, now); });
      if (!live.length) return;

      live.sort(function (a, b) { return String(b.start_at || "").localeCompare(String(a.start_at || "")); });

      // آخر لحظة: لو الطالب بدأ ينزل في الصفحة، منعرضش
      if ((window.scrollY || window.pageYOffset || 0) > CFG.scrollLimit) return;
      render(live[0]);
    }).catch(function (error) {
      clearTimeout(timer);
      warn("no interstitial:", error && error.message);
    });
  }

  window.SiteInterstitial = {
    version: "1.0.0",
    show: start,
    config: CFG
  };

  setTimeout(function () {
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
  }, CFG.delay);
})();
