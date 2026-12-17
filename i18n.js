/* جزء التحميل: بيحدد اللغة والاتجاه فورًا، وبيحمّل قاموس الترجمة الكبير في الخلفية
   عشان الملف الكبير ميعطّلش رسم الصفحة */
(function () {
  "use strict";
  var KEY = "site.lang";
  var lang = "ar";
  try {
    lang = localStorage.getItem(KEY) === "en" ? "en" : "ar";
  } catch (e) {}
  document.documentElement.setAttribute("data-lang", lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
  window.__SITE_DICT = window.__SITE_DICT || {};

  var loading = false;

  /* القاموس بيتحمّل لما نحتاجه بس: الوضع الإنجليزي أو أول ما الطالب يبدّل اللغة */
  window.__loadI18nDict = function () {
    if (loading) return;
    loading = true;
    var script = document.createElement("script");
    script.src = "i18n-dict.js";
    script.async = true;
    script.onload = script.onerror = function () {
      window.__SITE_DICT_READY = true;
      if (typeof window.__i18nDictReady === "function") window.__i18nDictReady();
    };
    (document.head || document.documentElement).appendChild(script);
  };

  if (lang === "en") window.__loadI18nDict();
})();

// تبديل لغة الموقع: عربي / إنجليزي
// نفس أسلوب theme.js: اللغة بتتحفظ على جهاز الطالب
// أي نص مش موجود في القاموس بيفضل عربي، مش بيفضى
// ==========================================
(function () {
  "use strict";

  var KEY = "site.lang";
  var DICT = window.__SITE_DICT || {};
  var ATTRS = ["placeholder", "title", "aria-label", "alt"];
  var SKIP = ".body-sec, .book-table, figure, .credits, .lesson-en, .lesson-ar, script, style, code, pre, [data-no-i18n], [data-i18n-html-en], [data-lesson-lang]";
  var PATTERNS = [
    [/تقدمك هنا:?\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)/, "Your progress here: $1 of $2"],
    [/الخطوة\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)/, "Step $1 of $2"],
    [/^أجبت عن\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)\s*(?:أسئلة|سؤال)?\s*\.\s*يجب حل جميع الأسئلة قبل التصحيح\.?$/, "You have answered $1 of $2. All the questions must be answered before checking."],
    [/^أجبت عن جميع الأسئلة\s*\(([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)\)\s*[—–-]?\s*يمكنك التصحيح الآن\.?$/, "You have answered all $1 of $2 questions - you can check your answers now."],
    [/^أجبت عن\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)\.\s*نتيجتك الحالية\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)\.?$/, "You have answered $1 of $2. Your current score is $3 out of $4."],
    [/^نتيجتك:?\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)$/, "Your score: $1 out of $2"],
    [/^نتيجتك:?\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)\s*ممتاز!$/, "Your score: $1 out of $2. Excellent!"],
    [/^نتيجتك:?\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)\s*راجع إجاباتك ثم حاول مرة أخرى\.?$/, "Your score: $1 out of $2. Review your answers and try again."],
    [/^إجابة غير صحيحة\.?\s*الإجابة الصحيحة:\s*(.+)$/, function (m, rest) { return "Wrong answer. Correct answer: " + (lookup(rest) || rest); }],
    [/^الإجابة الصحيحة:\s*(.+)$/, function (m, rest) { return "Correct answer: " + (lookup(rest) || rest); }],
    [/^درجتك:?\s*([0-9٠-٩]+)\s*من\s*([0-9٠-٩]+)$/, "Your score: $1 out of $2"]
  ];

  var liveStore = [];

  function remember(node, ar) {
    for (var i = 0; i < liveStore.length; i++) {
      if (liveStore[i].node === node) { liveStore[i].ar = ar; return; }
    }
    liveStore.push({ node: node, ar: ar });
  }

  var textStore = [];
  var attrStore = [];
  var htmlStore = [];
  var collected = false;

  function readLang() {
    try {
      var v = localStorage.getItem(KEY);
      return v === "en" ? "en" : "ar";
    } catch (e) {
      return "ar";
    }
  }

  function saveLang(lang) {
    try {
      localStorage.setItem(KEY, lang);
    } catch (e) {}
  }

  function norm(s) {
    return String(s == null ? "" : s)
      .replace(/[\u200e\u200f\u061c\u202a-\u202e]/g, "")
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function lookup(s) {
    var key = norm(s);
    if (Object.prototype.hasOwnProperty.call(DICT, key)) return DICT[key];
    for (var i = 0; i < PATTERNS.length; i++) {
      var m = key.match(PATTERNS[i][0]);
      if (!m) continue;
      if (typeof PATTERNS[i][1] === "function") return PATTERNS[i][1].apply(null, m);
      return key.replace(PATTERNS[i][0], PATTERNS[i][1]);
    }
    return null;
  }

  function skip(el) {
    return !el || !el.closest || !!el.closest(SKIP);
  }

  function collect() {
    if (collected) return;
    collected = true;
    if (!document.body) return;

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var value = node.nodeValue;
        if (!value || !/\S/.test(value)) return NodeFilter.FILTER_REJECT;
        if (!/[\u0600-\u06FF]/.test(value)) return NodeFilter.FILTER_REJECT;
        if (skip(node.parentElement)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    var node;
    while ((node = walker.nextNode())) {
      if (!lookup(node.nodeValue)) continue;
      textStore.push({ node: node, ar: node.nodeValue });
      var parent = node.parentElement;
      if (parent && !parent.hasAttribute("data-ar")) {
        parent.setAttribute("data-ar", norm(node.nodeValue));
      }
    }

    var els = document.body.querySelectorAll("[placeholder], [title], [aria-label], [alt]");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (skip(el)) continue;
      for (var a = 0; a < ATTRS.length; a++) {
        var raw = el.getAttribute(ATTRS[a]);
        if (raw && /[\u0600-\u06FF]/.test(raw) && lookup(raw)) {
          attrStore.push({ el: el, name: ATTRS[a], ar: raw });
        }
      }
    }

    var heads = document.querySelectorAll("[data-i18n-html-en]");
    for (var h = 0; h < heads.length; h++) {
      htmlStore.push({
        el: heads[h],
        ar: heads[h].getAttribute("data-ar-html") || heads[h].innerHTML,
        en: heads[h].getAttribute("data-i18n-html-en")
      });
      if (!heads[h].hasAttribute("data-ar-html")) {
        heads[h].setAttribute("data-ar-html", heads[h].innerHTML);
      }
    }
  }

  function applyStrings(lang) {
    var i, item;
    for (i = 0; i < textStore.length; i++) {
      item = textStore[i];
      if (lang === "en") {
        var en = lookup(item.ar);
        if (en) {
          var lead = item.ar.match(/^\s*/)[0];
          var trail = item.ar.match(/\s*$/)[0];
          item.node.nodeValue = lead + en + trail;
        }
      } else {
        item.node.nodeValue = item.ar;
      }
    }
    for (i = 0; i < attrStore.length; i++) {
      item = attrStore[i];
      var value = lang === "en" ? (lookup(item.ar) || item.ar) : item.ar;
      item.el.setAttribute(item.name, value);
    }
    for (i = 0; i < htmlStore.length; i++) {
      item = htmlStore[i];
      item.el.innerHTML = lang === "en" ? item.en : item.ar;
    }
    // نصوص الرسومات: أي عنصر عليه data-i18n-en بيتبدل في الاتجاهين
    var svgNodes = document.querySelectorAll("[data-i18n-en]");
    for (i = 0; i < svgNodes.length; i++) {
      var svgEl = svgNodes[i];
      if (svgEl.getAttribute("data-i18n-ar") === null) svgEl.setAttribute("data-i18n-ar", svgEl.textContent);
      svgEl.textContent = lang === "en" ? svgEl.getAttribute("data-i18n-en") : svgEl.getAttribute("data-i18n-ar");
    }
    if (lang === "en") {
      var title = document.title;
      if (title && /[\u0600-\u06FF]/.test(title) && lookup(title)) {
        document.title = lookup(title);
      }
    }
  }

  // ==========================================
  // محتوى الدرس: عربي وإنجليزي جنب بعض
  // العربي هو الأساس، والإنجليزي بيتحمّل عند الحاجة بس
  // لو التحميل فشل، العربي بيفضل ظاهر (مش بنسيب الصفحة فاضية)
  // ==========================================
  function showBlock(block) {
    block.removeAttribute("hidden");
  }

  function hideBlock(block) {
    block.setAttribute("hidden", "");
  }

  function applyLessonLang(lang) {
    var arBlocks = document.querySelectorAll('[data-lesson-lang="ar"]');
    var enBlock = document.querySelector('[data-lesson-lang="en"]');

    if (lang !== "en" || !enBlock) {
      for (var i = 0; i < arBlocks.length; i++) showBlock(arBlocks[i]);
      if (enBlock) hideBlock(enBlock);
      return;
    }

    var reveal = function () {
      showBlock(enBlock);
      for (var j = 0; j < arBlocks.length; j++) hideBlock(arBlocks[j]);
      document.documentElement.setAttribute("data-lesson-body", "en");
    };

    if (enBlock.getAttribute("data-loaded")) {
      reveal();
      return;
    }

    var src = enBlock.getAttribute("data-src");
    if (!src) return;

    fetch(src, { cache: "force-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("missing");
        return res.text();
      })
      .then(function (html) {
        if (!html || html.indexOf("data-empty") !== -1) throw new Error("empty");
        enBlock.innerHTML = html;
        enBlock.setAttribute("data-loaded", "1");
        reveal();
      })
      .catch(function () {
        // مفيش نسخة إنجليزية: نسيب العربي زي ما هو
        for (var k = 0; k < arBlocks.length; k++) showBlock(arBlocks[k]);
        hideBlock(enBlock);
        document.documentElement.setAttribute("data-lesson-body", "ar");
      });
  }

  function updateLangButtons() {
    var lang = document.documentElement.getAttribute("data-lang") || "ar";
    var buttons = document.querySelectorAll("[data-site-lang]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute(
        "aria-pressed",
        buttons[i].getAttribute("data-site-lang") === lang ? "true" : "false"
      );
    }
  }

  function addStyle() {
    if (document.getElementById("site-lang-style")) return;
    var style = document.createElement("style");
    style.id = "site-lang-style";
    style.textContent = [
      "[data-lesson-lang][hidden]{display:none !important}",
      "html[dir=ltr] body{text-align:left}",
      "html[dir=ltr] .theme-button{left:auto !important;right:22px !important}",
      "html[dir=ltr] table.book-table th,html[dir=ltr] table.book-table td{text-align:left}",
      "html[dir=ltr] .float-three{top:auto !important;bottom:16px !important;left:auto !important;right:-6px !important}",
      "html[dir=ltr] .floating{max-width:170px;line-height:1.35}",
      "html[dir=ltr] .hero-art{margin-inline-start:auto}",
      "@media print{html[dir=ltr] body{text-align:left}}"
    ].join("");
    document.head.appendChild(style);
  }

  // أي نص جديد بيتضاف بعد تحميل الصفحة (أزرار، قوائم، إعلانات) بيتترجم لو موجود في القاموس
  function watchNewNodes() {
    if (!window.MutationObserver || !document.body) return;
    var pending = null;
    var queue = [];
    var observer = new MutationObserver(function (records) {
      for (var q = 0; q < records.length; q++) queue.push(records[q]);
      if (pending) return;
      pending = setTimeout(function () {
        pending = null;
        var batch = queue;
        queue = [];
        var lang = document.documentElement.getAttribute("data-lang") || "ar";
        if (lang !== "en") return;
        for (var r = 0; r < batch.length; r++) {
          var rec = batch[r];
          if (rec.type === "characterData" && rec.target && rec.target.nodeType === 3) {
            var tv = rec.target.nodeValue;
            if (tv && /[\u0600-\u06FF]/.test(tv)) {
              var ten = lookup(tv);
              if (ten) {
                var tl = tv.match(/^\s*/)[0];
                var tt = tv.match(/\s*$/)[0];
                remember(rec.target, tv);
                rec.target.nodeValue = tl + ten + tt;
              }
            }
            continue;
          }
          var added = rec.addedNodes;
          for (var n = 0; n < added.length; n++) {
            var el = added[n];
            if (!el) continue;
            if (el.nodeType === 3) {
              translateTextNode(el);
              continue;
            }
            if (el.nodeType !== 1) continue;
            translateSubtree(el);
          }
        }
      }, 120);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function translateTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    var value = node.nodeValue;
    if (!value || !/[\u0600-\u06FF]/.test(value)) return;
    if (skip(node.parentElement)) return;
    var en = lookup(value);
    if (!en) return;
    remember(node, value);
    node.nodeValue = value.match(/^\s*/)[0] + en + value.match(/\s*$/)[0];
  }

  function translateSubtree(root) {
    if (!root || root.nodeType !== 1) return;
    var nodes = root.querySelectorAll ? root.querySelectorAll("*") : [];
    var targets = [root];
    for (var i = 0; i < nodes.length; i++) targets.push(nodes[i]);
    for (var t = 0; t < targets.length; t++) {
      var el = targets[t];
      if (skip(el)) continue;
      for (var c = el.firstChild; c; c = c.nextSibling) {
        if (c.nodeType !== 3) continue;
        var value = c.nodeValue;
        if (!value || !/[\u0600-\u06FF]/.test(value)) continue;
        var en = lookup(value);
        if (!en) continue;
        var lead = value.match(/^\s*/)[0];
        var trail = value.match(/\s*$/)[0];
        if (!el.hasAttribute("data-ar")) el.setAttribute("data-ar", norm(value));
        remember(c, value);
        c.nodeValue = lead + en + trail;
      }
    }
  }

  function setLang(lang, persist) {
    lang = lang === "en" ? "en" : "ar";
    if (persist !== false) saveLang(lang);
    document.documentElement.setAttribute("data-lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
    updateLangButtons();
    /* أول تبديل للإنجليزي: نحمّل القاموس وبعدين نكمل الترجمة */
    if (lang === "en" && !window.__SITE_DICT_READY) {
      window.__SITE_LANG_PENDING = { lang: "en", persist: persist !== false };
      if (typeof window.__loadI18nDict === "function") window.__loadI18nDict();
      return lang;
    }
    collect();
    applyStrings(lang);
    if (lang === "ar") {
      for (var li = 0; li < liveStore.length; li++) {
        var lv = liveStore[li];
        if (lv.node && lv.node.nodeType === 3) lv.node.nodeValue = lv.ar;
      }
      liveStore.length = 0;
    }
    applyLessonLang(lang);
    updateLangButtons();
    try {
      window.dispatchEvent(new CustomEvent("site:lang", { detail: { lang: lang } }));
    } catch (e) {}
    return lang;
  }

  // اللغة بتتحدد قبل ما الصفحة ترسم، عشان مفيش وميض عربي في الوضع الإنجليزي
  var initial = readLang();
  document.documentElement.setAttribute("data-lang", initial);
  document.documentElement.lang = initial;
  document.documentElement.dir = initial === "en" ? "ltr" : "rtl";

  var booted = false;

  function boot() {
    if (booted) return;
    if (!document.body) return;
    booted = true;
    addStyle();
    collect();
    applyStrings(initial);
    applyLessonLang(initial);
    updateLangButtons();
    watchNewNodes();
  }

  /* القاموس الكبير بيتحمّل في الخلفية: أول ما يوصل بنستخدمه */
  window.__i18nDictReady = function () {
    DICT = window.__SITE_DICT || {};
    /* القاموس وصل: نعيد بناء المخازن بالنصوص الجديدة */
    collected = false;
    textStore.length = 0;
    attrStore.length = 0;
    htmlStore.length = 0;
    if (booted) collect();
    if (initial === "en") boot();
    const pending = window.__SITE_LANG_PENDING;
    window.__SITE_LANG_PENDING = null;
    if (pending?.lang === "en" && document.documentElement.lang === "en") setLang("en", pending.persist);
  };

  window.SiteI18n = {
    t: function (ar) {
      var lang = document.documentElement.getAttribute("data-lang") || "ar";
      if (lang !== "en") return ar;
      return lookup(ar) || ar;
    },
    lang: function () {
      return document.documentElement.getAttribute("data-lang") || "ar";
    },
    set: setLang
  };

  window.setSiteLang = setLang;
  window.siteT = function (t) {
    var l = document.documentElement.getAttribute("data-lang") || "ar";
    if (l !== "en") return t;
    var v = lookup(t);
    if (v) return v;
    return lookup(String(t).trim()) || t;
  };
  window.getSiteLang = function () {
    return document.documentElement.getAttribute("data-lang") || "ar";
  };

  /* في الوضع العربي مفيش حاجة نستناها؛ في الإنجليزي بنستنى القاموس عشان مفيش وميض عربي */
  function maybeBoot() {
    if (initial === "en" && !window.__SITE_DICT_READY) return;
    boot();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", maybeBoot);
  } else {
    maybeBoot();
  }

  import("./site-runtime-settings.js?v=1").then(async runtime => {
    const settings = await runtime.settingsReady;
    if (!settings || runtime.underMaintenance(settings)) return;
    let saved;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (saved === "ar" || saved === "en") return;
    if (settings.default_lang === "en") setLang("en", false);
  }).catch(() => {});

  window.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    var lang = e.newValue === "en" ? "en" : "ar";
    if (lang === (document.documentElement.getAttribute("data-lang") || "ar")) return;
    setLang(lang);
  });
})();
