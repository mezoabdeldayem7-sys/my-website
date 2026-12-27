/* ==========================================================
   إصلاح ترتيب المعادلات والأرقام اللاتينية جوّه الكلام العربي (bidi)
   المشكلة: في سطر عربي، الرموز = + − × ÷ : / والأقواس والأرقام اللاتينية
   بتتعامل كأنها محايدة، فالسطر بيتعاد ترتيبه ويطلع متقطّع أو مقلوب.
   الحل: أي مقطع رياضي/لاتيني جوّه نص عربي بيتلف في <bdi dir="ltr">،
   فيتعامل كوحدة واحدة باتجاه واحد من غير ما يأثر على ترتيب الجملة.
   ملاحظة: مفيش أي تغيير في النص نفسه — اللف بيحصل في الـDOM بس.
   ========================================================== */
(function () {
  "use strict";

  if (window.__mzkBidi) return;
  window.__mzkBidi = 1;

  var SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1,
    CODE: 1, PRE: 1, KBD: 1, SAMP: 1, SVG: 1, MATH: 1, BDI: 1, BDO: 1,
    NOSCRIPT: 1, IFRAME: 1, CANVAS: 1, VIDEO: 1, AUDIO: 1
  };

  /* حروف/رموز ممكن تبدأ بيها الحزمة: لاتيني، أرقام، يوناني، وحدات، رموز رياضية */
  var START = "A-Za-z0-9\\u0660-\\u0669\\u0370-\\u03ff\\u00b0\\u00b1\\u00b2\\u00b3\\u00b5\\u00bc-\\u00be\\u2150-\\u215e" +
    "\\u2070-\\u209f\\u2113\\u2126\\u2200-\\u22ff\\u221a\\u2212\\u00d7\\u00f7(\\[";
  /* اللي ممكن يكمّل جوّه الحزمة: نفس الحروف + عمليات ومسافات وأقواس */
  var BODY = START + "\\u066b\\u066c.,;:!?\\/\\\\=_+\\-\\u2013\\u2014\\u00b7\\u2032\\u2033\\u2190-\\u21ff*^<>~%&@#$|{}\\)\\]\\t ";

  var RUN = new RegExp("[" + START + "][" + BODY + "]*", "g");
  /* لازم يكون فيها حرف لاتيني/يوناني/وحدة أو علامة عملية — مش أرقام لوحدها */
  var SIGNAL = /[A-Za-z\u0370-\u03ff\u00b0\u00b1\u00b2\u00b3\u00b5\u00bc-\u00be\u2150-\u215e\u2070-\u209f\u2113\u2126\u2200-\u22ff]|[=+\-\u2212\u00d7\u00f7\/\u00b7:^_<>\u2248\u2260\u2264\u2265\u2013\u2014\u2190-\u21ff\u2032\u2033]/;

  var dirCache = null;

  function isRTL(el) {
    if (!dirCache) dirCache = new Map();
    if (dirCache.has(el)) return dirCache.get(el);
    var d = "";
    try { d = getComputedStyle(el).direction || ""; } catch (e) {}
    var rtl = d !== "ltr";
    dirCache.set(el, rtl);
    return rtl;
  }

  function skipParent(el) {
    var e = el, guard = 0;
    while (e && e !== document.body && guard < 12) {
      if (e.nodeType === 1) {
        if (SKIP_TAGS[e.tagName]) return true;
        if (e.getAttribute && (e.getAttribute("data-no-bidi") !== null)) return true;
      }
      e = e.parentElement;
      guard += 1;
    }
    return false;
  }

  function fixNode(node) {
    var text = node.nodeValue;
    if (!text || text.length < 2) return false;
    if (!SIGNAL.test(text)) return false;

    var parent = node.parentNode;
    if (!parent || parent.nodeType !== 1) return false;
    if (skipParent(parent)) return false;
    if (!isRTL(parent)) return false;

    RUN.lastIndex = 0;
    var m, last = 0, parts = null;
    while ((m = RUN.exec(text)) !== null) {
      var raw = m[0];
      var lead = raw.length - raw.replace(/^\s+/, "").length;
      var core = raw.trim();
      if (!core || !SIGNAL.test(core)) continue;
      var start = m.index + lead;
      if (!parts) parts = [];
      if (start > last) parts.push(text.slice(last, start));
      parts.push({ math: core });
      last = start + core.length;
    }
    if (!parts) return false;
    if (last < text.length) parts.push(text.slice(last));

    var frag = document.createDocumentFragment();
    for (var i = 0; i < parts.length; i += 1) {
      var p = parts[i];
      if (typeof p === "string") {
        frag.appendChild(document.createTextNode(p));
      } else {
        var b = document.createElement("bdi");
        b.setAttribute("dir", "ltr");
        b.textContent = p.math;
        frag.appendChild(b);
      }
    }
    parent.replaceChild(frag, node);
    return true;
  }

  function run() {
    if (!document.body) return;
    dirCache = null;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var batch = [], n;
    while ((n = walker.nextNode())) batch.push(n);
    var changed = 0;
    for (var i = 0; i < batch.length; i += 1) {
      try { if (fixNode(batch[i])) changed += 1; } catch (e) {}
    }
    return changed;
  }

  window.__mzkBidiRun = run;

  if (document.readyState !== "loading") setTimeout(run, 60);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(run, 60); });
  window.addEventListener("load", function () { setTimeout(run, 400); });
  document.addEventListener("bankItemsReady", function () { setTimeout(run, 300); });
  setTimeout(run, 1500);
  setTimeout(run, 3500);
})();
