/* ==========================================================
   بنوك الأسئلة — الشكل التفاعلي الموحد لكل البنوك
   بيشتغل على أي .bank-items details.qa بعد ما bank-data.js يرسم الأسئلة
   اختيار من متعدد: اختار → «صحح» → أخضر/أحمر
   مقالي: «شوف الإجابة» / «اخفي الإجابة»
   النصوص بتتظبط dir=auto عشان العربي والإنجليزي والفرنساوي يظهروا صح
   ========================================================== */
(function () {
  var FIGS = [
    { match: "يمر مدار السرطان بمجموعة", img: "images/bank-figs/arab-world-tropic.png", alt: "خريطة الوطن العربي ومدار السرطان",
      cap: "خريطة الوطن العربي: الدول العربية بالأصفر، وخط مدار السرطان بالأحمر المتقطع يمر على موريتانيا والجزائر وليبيا ومصر والسعودية وعُمان والإمارات.",
      src: "المصدر: Natural Earth — ملكية عامة (Public Domain) — الأسماء العربية وخط المدار مضافان" },
    { match: "تكتل اقتصادى بين شطرى الأمة العربية", img: "images/bank-figs/arab-world-tropic.png", alt: "خريطة الوطن العربي وحدوده البرية",
      cap: "خريطة الوطن العربي بحدوده البرية: اتصال شطري الأمة العربية يمر عبر مصر وسيناء، والبحر الأحمر يفصل شبه الجزيرة العربية عن أفريقيا.",
      src: "المصدر: Natural Earth — ملكية عامة (Public Domain) — الأسماء العربية مضافة" },
    { match: "تمر دوائر العرض الرئيسيه فى دول", img: "images/bank-figs/world-latitudes-blocs.png", alt: "دوائر العرض الرئيسية والتكتلات الاقتصادية",
      cap: "دوائر العرض الرئيسية والتكتلات الاقتصادية: خريطة العالم بدوائر العرض الخمس والتكتلات الاقتصادية الكبرى مظللة بالألوان.",
      src: "المصدر: Natural Earth — ملكية عامة (Public Domain) — دوائر العرض والتظليل والأسماء مضافة" },
    { match: "تنظيم العلاقات بين السلطات الثلاثة", img: "images/bank-figs/authorities-three-branches.jpg", alt: "السلطات الثلاث",
      cap: "السلطات الثلاث: مخطط يوضّح العلاقة بين السلطة التنفيذية والتشريعية والقضائية والرقابة المتبادلة بينها.",
      src: "المصدر: Wikimedia Commons — ملكية عامة (حكومة الولايات المتحدة)" },
    { match: "الهرم السكاني الموضح أمامك", img: "images/bank-figs/population-pyramid.png", alt: "الهرم السكاني",
      cap: "الهرم السكاني: توزيع السكان حسب السن والنوع في صورة هرم سكاني ملوّن (صورة توضيحية).",
      src: "المصدر: Wikimedia Commons — Tweedle — CC BY-SA 4.0" },
    { match: "ادرس خريطة العالم السياسية قبل الحرب العالمية الأولى", img: "images/bank-figs/world-1914-vs-now.jpg", alt: "خريطة العالم 1914 وخريطة اليوم",
      cap: "فوق: خريطة العالم السياسية سنة ١٩١٤ (قبل الحرب العالمية الأولى). تحت: خريطة العالم السياسية الحالية بعد تفكك الإمبراطوريات واستقلال الدول.",
      src: "المصدر: Wikimedia Commons — World History Project/OER — CC BY 4.0 — وخريطة CIA World Factbook — ملكية عامة" },
    { match: "بتحليلك لخريطة العالم السياسية قبل الحرب العالمية الأولى", img: "images/bank-figs/world-1914.jpg", alt: "خريطة العالم السياسية 1914",
      cap: "خريطة العالم السياسية سنة ١٩١٤: الإمبراطوريات الاستعمارية (البريطانية والفرنسية والألمانية والعثمانية) قبل الحرب العالمية الأولى.",
      src: "المصدر: Wikimedia Commons — World History Project/OER — CC BY 4.0" },
    { match: "لاحظ خريطة العالم السياسية قبل الحرب العالمية الاولى", img: "images/bank-figs/world-1914.jpg", alt: "خريطة العالم السياسية 1914",
      cap: "خريطة العالم السياسية سنة ١٩١٤: توزيع المستعمرات والدول قبل الحرب العالمية الأولى.",
      src: "المصدر: Wikimedia Commons — World History Project/OER — CC BY 4.0" },
    { match: "تم تقسيم الدول من قبل الدول الاستعمارية", img: "images/bank-figs/world-political.jpg", alt: "خريطة العالم السياسية الحالية",
      cap: "خريطة العالم السياسية الحالية: الحدود التي رسمتها الدول الاستعمارية بعد الحرب العالمية الأولى، وبعضها قطع مناطق القبائل.",
      src: "المصدر: Wikimedia Commons — CIA World Factbook — ملكية عامة" },
    { match: "مشكلة سياسية نتجت عن تدخل", img: "images/bank-figs/world-political.jpg", alt: "خريطة العالم السياسية",
      cap: "خريطة العالم السياسية الحالية بأسماء الدول، تساعد في تحديد موقع الدولة الجزيرة والمنطقة المتأثرة بالتدخل.",
      src: "المصدر: Wikimedia Commons — CIA World Factbook — ملكية عامة" },
    { match: "الدوله الفيدراليه التى يختفى", img: "images/bank-figs/world-political.jpg", alt: "خريطة العالم السياسية",
      cap: "خريطة العالم السياسية الحالية: توزيع الدول الفيدرالية على القارات.",
      src: "المصدر: Wikimedia Commons — CIA World Factbook — ملكية عامة" }
  ];
  window.__MZK_BANK_FIGS__ = FIGS;

  "use strict";

  if (window.__MZK_BANK_INTERACTIVE__) return;
  window.__MZK_BANK_INTERACTIVE__ = true;

  var CSS = [
    ".iq-card{padding:15px;margin:14px 0;background:rgba(128,128,128,.06);border:1px solid rgba(128,128,128,.28);border-radius:13px}",
    ".iq-q{font-size:16px;font-weight:700;margin-bottom:10px;line-height:1.9;display:block}",
    ".iq-q .iq-n{color:#e8bd4c;margin-inline-end:6px}",
    ".iq-q .iq-t{unicode-bidi:isolate}",
    ".iq-q .iq-src{display:block;font-weight:400;font-size:12px;opacity:.65;margin-top:4px}",
    ".iq-opts{display:grid;gap:8px;margin:10px 0}",
    ".iq-opt{display:flex;gap:10px;align-items:center;padding:11px 13px;border:1px solid rgba(128,128,128,.4);border-radius:11px;background:rgba(128,128,128,.05);cursor:pointer;font-size:15px;line-height:1.7}",
    ".iq-opt input{margin:0;accent-color:#e8bd4c;flex:none;order:3}",
    ".iq-l{flex:none;font-weight:700;color:#e8bd4c}",
    ".iq-tx{flex:1;unicode-bidi:isolate;text-align:start}",
    ".iq-opt.ok{border-color:#2f7a4d;background:rgba(47,122,77,.14)}",
    ".iq-opt.bad{border-color:#a33;background:rgba(170,51,51,.12)}",
    ".iq-check{margin-top:6px;border:0;border-radius:11px;padding:11px 20px;font-weight:700;background:#e8bd4c;color:#16120a;cursor:pointer;font-size:15px}",
    ".iq-fb{margin-top:10px;font-size:14px;font-weight:700}",
    ".iq-fb.good{color:#2f7a4d}.iq-fb.bad{color:#c0392b}",
    ".iq-ans{margin-top:10px;padding:12px 14px;border-radius:11px;background:rgba(128,128,128,.08);border:1px solid rgba(128,128,128,.3);font-size:14px;line-height:1.9}",
    ".iq-ans[hidden]{display:none}",
    ".iq-ans p{margin:6px 0}",
    ".qgrid > .bank-items{display:contents}",
    ".iq-opts-static .iq-opt{cursor:default}",
    ".iq-na{margin:10px 0 0;font-size:13px;opacity:.7;font-style:italic}",
    ".iq-prop{margin:0 0 10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;line-height:1.7}",
    ".iq-prop b{font-weight:800;font-size:12px;padding:3px 10px;border-radius:999px;background:rgba(232,189,76,.14);border:1px solid rgba(232,189,76,.5);color:#e8bd4c;white-space:nowrap}",
    ".iq-prop span{opacity:.7}",
    "body.light-mode .iq-prop b{color:#8a6400;border-color:rgba(138,100,0,.45);background:rgba(138,100,0,.1)}",
    ".iq-show{margin-top:6px;border:1px solid rgba(128,128,128,.4);border-radius:11px;padding:10px 16px;background:transparent;color:#b8860b;font-weight:700;cursor:pointer;font-size:14px}",
    /* ---- وضوح العرض: الأسطر، والأسئلة الطويلة، والدايلوج، والقطعة ---- */
    ".iq-q{display:flex;flex-wrap:wrap;gap:0 8px;align-items:baseline;text-align:start}",
    ".iq-n{flex:none}",
    ".iq-t{flex:1 1 0;min-width:0;white-space:pre-wrap;text-align:start;overflow-wrap:anywhere}",
    ".iq-src{flex:0 0 100%}",
    ".iq-tx{white-space:pre-wrap;overflow-wrap:anywhere}",
    ".iq-ans,.iq-ans .iq-ans-part{white-space:pre-wrap;overflow-wrap:anywhere}",
    ".iq-ans .iq-ans-part{unicode-bidi:plaintext;text-align:start}",
    ".iq-ans-lab{display:block;margin:8px 0 2px;font-size:13px;font-weight:800;color:#e8bd4c;letter-spacing:.2px}",
    "body.light-mode .iq-ans-lab{color:#8a6400}",
    ".iq-card.iq-long .iq-t{font-weight:500;line-height:2.05}",
    ".iq-passage{margin:2px 0 0;padding:12px 14px;border:1px solid rgba(128,128,128,.28);border-inline-start:4px solid #e8bd4c;border-radius:11px;background:rgba(128,128,128,.06);font-weight:400;line-height:2.05;text-align:start}",
    ".iq-passage p{margin:0 0 8px}",
    ".iq-passage p:last-child{margin-bottom:0}",
    ".iq-dlg{margin:2px 0 0;padding:12px 14px;border:1px solid rgba(128,128,128,.28);border-radius:11px;background:rgba(128,128,128,.06);display:grid;gap:9px}",
    ".iq-turn{margin:0;display:flex;gap:8px;align-items:baseline;text-align:start;line-height:1.95}",
    ".iq-turn .iq-sp{flex:none;font-weight:800;color:#e8bd4c;white-space:nowrap}",
    ".iq-turn .iq-say{flex:1 1 0;min-width:0;overflow-wrap:anywhere;white-space:pre-wrap}",
    ".iq-dintro{margin:0 0 4px;line-height:1.95}",
    "body.light-mode .iq-turn .iq-sp{color:#8a6400}"
  ].join("");

  function injectStyle() {
    if (document.getElementById("iq-style2")) return;
    var st = document.createElement("style");
    st.id = "iq-style2";
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function isLatinOnly(text) {
    var t = String(text || "");
    if (/[\u0600-\u06FF]/.test(t)) return false;
    return /[A-Za-zÀ-ÿ]/.test(t);
  }

  function setDir(el, text) {
    el.setAttribute("dir", isLatinOnly(text) ? "ltr" : "auto");
    el.style.unicodeBidi = "isolate";
  }

  /* نص السؤال بسطوره: <br> بيتحول لسطر جديد، والمسافات الزيادة بتتشال
     من غير ما تتغير كلمة واحدة من النص نفسه */
  function textOf(el) {
    if (!el) return "";
    var c = el.cloneNode(true);
    [].slice.call(c.querySelectorAll("br")).forEach(function (b) {
      b.parentNode.replaceChild(document.createTextNode("\n"), b);
    });
    [].slice.call(c.querySelectorAll("p,div,li,tr")).forEach(function (n) {
      n.appendChild(document.createTextNode("\n"));
    });
    return (c.textContent || "").replace(/\r/g, "").replace(/\u00a0/g, " ")
      .replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n").trim();
  }

  function latinTxt(t) { return !/[\u0600-\u06FF]/.test(t) && /[A-Za-z]/.test(t); }
  function isTurn(l) { return /^\s*[A-Z][A-Za-z.'\- ]{0,24}:\s*\S/.test(l); }

  /* الدايلوج: كل متكلم في سطر لوحده، والاسم بلون ذهبي */
  function buildDialogue(tEl, lines) {
    var box = document.createElement("div");
    box.className = "iq-dlg";
    lines.forEach(function (l) {
      var m = /^\s*([A-Z][A-Za-z.'\- ]{0,24}:)\s*([\s\S]*)$/.exec(l);
      if (m) {
        var p = document.createElement("p");
        p.className = "iq-turn";
        var sp = document.createElement("span");
        sp.className = "iq-sp";
        sp.textContent = m[1];
        var say = document.createElement("span");
        say.className = "iq-say";
        say.textContent = m[2];
        p.appendChild(sp);
        p.appendChild(say);
        box.appendChild(p);
      } else {
        var d = document.createElement("p");
        d.className = "iq-dintro";
        d.textContent = l;
        box.appendChild(d);
      }
    });
    tEl.appendChild(box);
  }

  /* القطعة والبراجراف: بلوك مقروء بأسطره */
  function buildPassage(tEl, lines) {
    var box = document.createElement("div");
    box.className = "iq-passage";
    lines.forEach(function (l) {
      var p = document.createElement("p");
      p.textContent = l;
      box.appendChild(p);
    });
    tEl.appendChild(box);
  }

  /* بيختار شكل عرض نص السؤال ويرجع نوع العرض */
  function renderQ(tEl, txt) {
    tEl.textContent = "";
    var lines = String(txt).split("\n").filter(function (l) { return l.trim(); });
    if (!latinTxt(txt)) { tEl.textContent = txt; return lines.length > 1 ? "multi" : "plain"; }
    if (lines.length === 1) {
      var parts = lines[0].split(/\s+[\u2014\u2013]\s+/);
      if (parts.length >= 2 && parts.filter(isTurn).length >= 2) { buildDialogue(tEl, parts); return "dlg"; }
    }
    var turns = lines.filter(isTurn);
    if (turns.length >= 2 && turns.length * 2 >= lines.length) { buildDialogue(tEl, lines); return "dlg"; }
    var maxLen = 0;
    lines.forEach(function (l) { if (l.length > maxLen) maxLen = l.length; });
    if (lines.length >= 3 || maxLen >= 150) { buildPassage(tEl, lines); return "passage"; }
    tEl.textContent = txt;
    return lines.length > 1 ? "multi" : "plain";
  }

  function cloneBlock(el) {
    if (!el) return null;
    var box = document.createElement("p");
    box.className = el.className;
    box.innerHTML = el.innerHTML;
    setDir(box, el.textContent);
    return box;
  }

  /* شارة «إجابة مقترحة» — بتظهر في الصفوف اللي كلاسها bank-prop بس */
  function propNote() {
    var wrap = document.createElement("p");
    wrap.className = "iq-prop";
    var tag = document.createElement("b");
    tag.textContent = "إجابة مقترحة";
    wrap.appendChild(tag);
    return wrap;
  }

  /* شارة «إجابة من المفتاح الرسمي» — في أقسام الامتحانات والنماذج الاسترشادية
     اللي إجابتها مش مقترحة (يعني من المفتاح). أقسام المنهج ما بتاخدهاش. */
  function officialNote() {
    var wrap = document.createElement("p");
    wrap.className = "iq-prop iq-official";
    var tag = document.createElement("b");
    tag.textContent = "إجابة من المفتاح الرسمي";
    wrap.appendChild(tag);
    return wrap;
  }

  /* عنوان القسم: أول h2/h3 قبله في نفس الحاوية (الصفحات مش كلها بنفس الشكل) */
  function sectionHeadingOf(box) {
    var el = box;
    for (var up = 0; up < 6 && el; up += 1) {
      var sib = el.previousElementSibling;
      while (sib) {
        if (/^H[1-6]$/.test(sib.tagName)) return sib.textContent || "";
        var inner = sib.querySelector ? sib.querySelector("h2,h3") : null;
        if (inner) return inner.textContent || "";
        sib = sib.previousElementSibling;
      }
      el = el.parentElement;
    }
    return "";
  }

  function isOfficialSection(d) {
    var box = d.closest ? d.closest(".bank-items") : null;
    if (!box) return false;
    if (box.__mzkOfficial === undefined) {
      var t = sectionHeadingOf(box);
      box.__mzkOfficial = /امتحان|نموذج استرشادي|نماذج استرشادية/.test(t);
    }
    return box.__mzkOfficial;
  }

  function build(d) {
    var sum = d.querySelector("summary");
    if (!sum) return;
    var isProp = d.classList.contains("bank-prop");

    var ul = d.querySelector("ul.bank-opts");
    var ansP = d.querySelector(".bank-ans");
    var explP = d.querySelector(".bank-expl");
    /* الإجابة ممكن تكون محفوظة في أكتر من حاوية: bank-ans أو qa-a أو bank-expl أو details.sol */
    var rawAns = [].slice.call(d.querySelectorAll(".bank-ans, .qa-a, .bank-expl, details.sol"));
    var ansParts = rawAns.filter(function (el) {
      return !rawAns.some(function (o) { return o !== el && o.contains(el); });
    });

    var card = document.createElement("div");
    card.className = "iq-card";

    var head = document.createElement("div");
    head.className = "iq-q";

    var src = sum.querySelector("span");
    var raw = sum.cloneNode(true);
    if (src && raw.querySelector("span")) raw.querySelector("span").remove();

    var txt = textOf(raw);
    var m = txt.match(/^([٠-٩0-9]+\s*[.\-])\s*([\s\S]*)$/);
    var num = m ? m[1] : "";
    var bodyTxt = m ? m[2] : txt;

    var nEl = document.createElement("span");
    nEl.className = "iq-n";
    nEl.textContent = num;

    var tEl = document.createElement("span");
    tEl.className = "iq-t";
    var qkind = renderQ(tEl, bodyTxt);
    setDir(tEl, bodyTxt);
    if (qkind === "passage" || qkind === "dlg" || bodyTxt.length > 220) card.classList.add("iq-long");

    var sEl = document.createElement("span");
    sEl.className = "iq-src";
    if (src) sEl.innerHTML = src.innerHTML;

    head.appendChild(nEl);
    head.appendChild(tEl);
    head.appendChild(sEl);
    card.appendChild(head);
    var figs = [].slice.call(d.querySelectorAll("figure"));
    if (!figs.length) figs = [].slice.call(d.querySelectorAll("img, svg"));
    figs.forEach(function (n) { card.appendChild(n.cloneNode(true)); });
    if (isProp) card.appendChild(propNote());
    else if (isOfficialSection(d)) card.appendChild(officialNote());

    var FIGMAP = window.__MZK_BANK_FIGS__ || [];
    /* الشكل اترسم خلاص في اللوب اللي فوق — من غير كده بيتكرر مرتين في نفس الكارت */
    var figEl = figs.length ? null : d.querySelector("figure");
    var figData = null;
    if (!figEl && FIGMAP.length) {
      for (var fi = 0; fi < FIGMAP.length; fi += 1) {
        var fm = FIGMAP[fi];
        if (fm && fm.match && bodyTxt.indexOf(fm.match) !== -1) { figData = fm; break; }
      }
    }
    if (figEl) {
      var f2 = figEl.cloneNode(true);
      f2.style.maxWidth = "100%";
      card.appendChild(f2);
    } else if (figData) {
      var fig = document.createElement("figure");
      fig.className = "iq-fig";
      fig.style.cssText = "margin:12px 0 4px;text-align:center";
      var img = document.createElement("img");
      img.src = figData.img;
      img.alt = figData.alt || "";
      img.loading = "lazy";
      img.style.cssText = "max-width:100%;height:auto;border-radius:10px;display:block;margin:auto";
      fig.appendChild(img);
      var cap = document.createElement("figcaption");
      cap.style.cssText = "font-size:13.5px;line-height:1.8;margin-top:8px;color:inherit";
      cap.textContent = figData.cap || "";
      if (figData.src) {
        var srcS = document.createElement("span");
        srcS.style.cssText = "display:block;font-size:11.5px;opacity:.7;margin-top:4px";
        srcS.textContent = figData.src;
        cap.appendChild(srcS);
      }
      fig.appendChild(cap);
      card.appendChild(fig);
    }

    var box = document.createElement("div");
    box.className = "iq-ans";
    box.hidden = true;
    /* «الإجابة:» أو «التوضيح:» في سطر لوحده، عشان النص الإنجليزي اللي بعدها
       ياخد اتجاهه الطبيعي من الشمال لليمين */
    var LABELS = /^(الإجابة|الجواب|التوضيح|الشرح|ملاحظة|Answer|Explanation|Note)\s*:\s*$/i;
    function labelLine(el) {
      var f = el && el.firstElementChild;
      if (!(f && /^(B|STRONG)$/.test(f.tagName) && LABELS.test((f.textContent || "").trim()))) return [el];
      var lab = document.createElement("p");
      lab.className = "iq-ans-lab";
      lab.textContent = (f.textContent || "").trim();
      var rest = document.createElement("p");
      rest.className = el.className;
      while (f.nextSibling) rest.appendChild(f.nextSibling);
      var out = [lab];
      if (rest.textContent.trim() || rest.children.length) {
        setDir(rest, rest.textContent);
        rest.style.unicodeBidi = "plaintext";
        out.push(rest);
      }
      return out;
    }
    if (ansParts.length) {
      ansParts.forEach(function (el) {
        var cl = el.cloneNode(true);
        var sm = cl.querySelector ? cl.querySelector("summary") : null;
        if (sm) sm.parentNode.removeChild(sm);
        /* كل جزء (الإجابة / التوضيح) في سطر مستقل بدل ما يتلزقوا في بعض */
        var parts = [].slice.call(cl.children).filter(function (ch) { return /^(P|DIV)$/.test(ch.tagName); });
        if (parts.length) {
          parts.forEach(function (ch) {
            var b2 = document.createElement("p");
            b2.className = "iq-ans-part";
            b2.innerHTML = ch.innerHTML;
            setDir(b2, ch.textContent);
            labelLine(b2).forEach(function (n) { box.appendChild(n); });
          });
        } else {
          var b = document.createElement("p");
          b.className = "iq-ans-part";
          b.innerHTML = cl.innerHTML;
          setDir(b, cl.textContent);
          labelLine(b).forEach(function (n) { box.appendChild(n); });
        }
      });
    } else {
      var a1 = cloneBlock(ansP), a2 = cloneBlock(explP);
      if (a1) labelLine(a1).forEach(function (n) { box.appendChild(n); });
      if (a2) labelLine(a2).forEach(function (n) { box.appendChild(n); });
    }

    if (!ul) {
      var bShow = document.createElement("button");
      bShow.type = "button";
      bShow.className = "iq-show";
      /* سؤال من غير اختيارات (مقالي/توصيل/إكمال): الإجابة ظاهرة من الأول
         لأنه مفيش حاجة تتجاوب هنا، وفيها زرار يخفيها */
      bShow.textContent = "اخفي الإجابة";
      box.hidden = false;
      bShow.addEventListener("click", function () {
        box.hidden = !box.hidden;
        bShow.textContent = box.hidden ? "شوف الإجابة" : "اخفي الإجابة";
      });
      card.appendChild(bShow);
      card.appendChild(box);
      d.parentNode.replaceChild(card, d);
      return;
    }

    var lis = [].slice.call(ul.querySelectorAll("li"));
    var correct = -1;
    lis.forEach(function (li, i) { if (li.classList.contains("ok")) correct = i; });
    /* صف مقترح من غير علامة ok: بيتعرض للقراءة بس بدل ما «صحح» يطلع غلط دايمًا */
    var readOnly = isProp && correct < 0;

    var opts = document.createElement("div");
    opts.className = readOnly ? "iq-opts iq-opts-static" : "iq-opts";
    var name = "iq" + (Math.random().toString(36).slice(2, 8));

    lis.forEach(function (li, i) {
      var lab = document.createElement("label");
      lab.className = readOnly ? "iq-opt iq-opt-static" : "iq-opt";

      var letNode = li.querySelector(".l");
      var letter = letNode ? letNode.textContent.trim() : "";

      var copy = li.cloneNode(true);
      var l2 = copy.querySelector(".l");
      if (l2) l2.remove();

      var lEl = document.createElement("span");
      lEl.className = "iq-l";
      lEl.textContent = letter;

      var txEl = document.createElement("span");
      txEl.className = "iq-tx";
      txEl.innerHTML = copy.innerHTML.trim();
      setDir(txEl, copy.textContent);

      lab.appendChild(lEl);
      lab.appendChild(txEl);
      if (!readOnly) {
        var inp = document.createElement("input");
        inp.type = "radio";
        inp.name = name;
        inp.value = String(i);
        lab.appendChild(inp);
      }
      opts.appendChild(lab);
    });

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "iq-check";
    btn.textContent = "صحح";

    var fb = document.createElement("div");
    fb.className = "iq-fb";

    btn.addEventListener("click", function () {
      var sel = opts.querySelector("input:checked");
      if (!sel) {
        fb.className = "iq-fb bad";
        fb.textContent = "اختار إجابة الأول.";
        return;
      }
      var pick = parseInt(sel.value, 10);
      var labs = [].slice.call(opts.querySelectorAll(".iq-opt"));
      labs.forEach(function (l, i) {
        l.classList.remove("ok", "bad");
        if (i === correct) l.classList.add("ok");
        else if (i === pick) l.classList.add("bad");
      });
      if (pick === correct) {
        fb.className = "iq-fb good";
        fb.textContent = "✓ صح";
      } else {
        fb.className = "iq-fb bad";
        fb.textContent = "✗ غلط — الإجابة الصح معلّمة بالأخضر";
      }
      box.hidden = false;
    });

    card.appendChild(opts);
    if (readOnly) {
      box.hidden = false;
      card.appendChild(box);
    } else {
      card.appendChild(btn);
      card.appendChild(fb);
      card.appendChild(box);
    }
    d.parentNode.replaceChild(card, d);
  }


  /* سؤال من غير إجابة نموذجية: يتعرض كامل بالاختيارات، من غير «صحح» ومن غير تلوين */
  function buildPlain(d, sum) {
    var card = document.createElement("div");
    card.className = "iq-card iq-card-plain";
    var head = document.createElement("div");
    head.className = "iq-q";
    var src = sum.querySelector("span");
    var raw = sum.cloneNode(true);
    if (src && raw.querySelector("span")) raw.querySelector("span").remove();
    var txt = textOf(raw);
    var m = txt.match(/^([\u0660-\u06690-9]+\s*[.\-])\s*([\s\S]*)$/);
    var nEl = document.createElement("span");
    nEl.className = "iq-n";
    nEl.textContent = m ? m[1] : "";
    var tEl = document.createElement("span");
    tEl.className = "iq-t";
    renderQ(tEl, m ? m[2] : txt);
    setDir(tEl, m ? m[2] : txt);
    head.appendChild(nEl); head.appendChild(tEl);
    var sEl = document.createElement("span");
    sEl.className = "iq-src";
    if (src) sEl.innerHTML = src.innerHTML;
    head.appendChild(sEl);
    card.appendChild(head);
    var plainTxt = m ? m[2] : txt;
    var PMAP = window.__MZK_BANK_FIGS__ || [];
    for (var pi = 0; pi < PMAP.length; pi += 1) {
      var pf = PMAP[pi];
      if (pf && pf.match && plainTxt.indexOf(pf.match) !== -1) {
        var pfig = document.createElement("figure");
        pfig.className = "iq-fig";
        pfig.style.cssText = "margin:12px 0 4px;text-align:center";
        var pimg = document.createElement("img");
        pimg.src = pf.img;
        pimg.alt = pf.alt || "";
        pimg.loading = "lazy";
        pimg.style.cssText = "max-width:100%;height:auto;border-radius:10px;display:block;margin:auto";
        pfig.appendChild(pimg);
        var pcap = document.createElement("figcaption");
        pcap.style.cssText = "font-size:13.5px;line-height:1.8;margin-top:8px;color:inherit";
        pcap.textContent = pf.cap || "";
        if (pf.src) {
          var psrc = document.createElement("span");
          psrc.style.cssText = "display:block;font-size:11.5px;opacity:.7;margin-top:4px";
          psrc.textContent = pf.src;
          pcap.appendChild(psrc);
        }
        pfig.appendChild(pcap);
        card.appendChild(pfig);
        break;
      }
    }
    var ul = d.querySelector("ul.bank-opts");
    if (ul) {
      var opts = document.createElement("div");
      opts.className = "iq-opts iq-opts-static";
      [].slice.call(ul.querySelectorAll("li")).forEach(function (li, i) {
        var row = document.createElement("div");
        row.className = "iq-opt iq-opt-static";
        var letNode = li.querySelector(".l");
        var lEl = document.createElement("span");
        lEl.className = "iq-l";
        lEl.textContent = letNode ? letNode.textContent.trim() : String(i + 1);
        var copy = li.cloneNode(true);
        var l2 = copy.querySelector(".l");
        if (l2) l2.remove();
        var txEl = document.createElement("span");
        txEl.className = "iq-tx";
        txEl.innerHTML = copy.innerHTML.trim();
        setDir(txEl, copy.textContent);
        row.appendChild(lEl); row.appendChild(txEl);
        opts.appendChild(row);
      });
      card.appendChild(opts);
    }
    var na = document.createElement("p");
    na.className = "iq-na";
    na.textContent = "\u0627\u0644\u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062c\u064a\u0629 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d\u0629";
    card.appendChild(na);
    d.parentNode.replaceChild(card, d);
  }

  function runPlain() {
    [].slice.call(document.querySelectorAll(".bank-items details.qa")).forEach(function (d) {
      /* صف «إجابة مقترحة» بيتعامل في build() — إلا لو ناقصه li.ok */
      if (d.classList.contains("bank-prop")) return;
      if (!d.querySelector(".bank-na")) return;
      var sum = d.querySelector("summary");
      if (sum) buildPlain(d, sum);
    });
  }

  function run() {
    injectStyle();
    runPlain();
    [].slice.call(document.querySelectorAll(".bank-items details.qa")).forEach(build);
  }

  document.addEventListener("bankItemsReady", run);
  if (document.readyState !== "loading") run();
  else document.addEventListener("DOMContentLoaded", run);

  window.addEventListener("load", run);
  setTimeout(run, 1200);

  window.BankInteractive = { run: run };
})();

/* ==========================================================
   البنوك اللي بجافاسكريبت قديم: fieldset.question + radio + details.sol
   (الأحياء والكيمياء) — بنحوّلها لنفس شكل الكارت: اختيار + «صحح» + الإجابة
   ========================================================== */
(function () {
  "use strict";

  var AR_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];

  function cleanNum(t) {
    var m = String(t || "").trim().match(/^([٠-٩0-9]+\s*[.\-])\s*([\s\S]*)$/);
    return m ? { num: m[1], text: m[2] } : { num: "", text: String(t || "").trim() };
  }

  function buildFieldset(fs) {
    var legend = fs.querySelector("legend");
    var labels = [].slice.call(fs.querySelectorAll("label.option"));
    if (!legend || !labels.length) return;

    var q = cleanNum(legend.textContent);
    var card = document.createElement("div");
    card.className = "iq-card";

    var head = document.createElement("div");
    head.className = "iq-q";
    var nEl = document.createElement("span");
    nEl.className = "iq-n";
    nEl.textContent = q.num;
    var tEl = document.createElement("span");
    tEl.className = "iq-t";
    tEl.setAttribute("dir", "auto");
    tEl.style.unicodeBidi = "isolate";
    tEl.textContent = q.text;
    head.appendChild(nEl);
    head.appendChild(tEl);
    card.appendChild(head);
    var figs = [].slice.call(fs.querySelectorAll("figure"));
    if (!figs.length) figs = [].slice.call(fs.querySelectorAll("img, svg"));
    figs.forEach(function (n) { card.appendChild(n.cloneNode(true)); });

    var opts = document.createElement("div");
    opts.className = "iq-opts";
    var name = "iqf" + Math.random().toString(36).slice(2, 8);
    var correct = -1;

    labels.forEach(function (lab, i) {
      var inp0 = lab.querySelector("input");
      if (inp0 && inp0.getAttribute("data-correct") === "yes") correct = i;
      var txt = (lab.querySelector("span") ? lab.querySelector("span").textContent : lab.textContent) || "";

      var box = document.createElement("label");
      box.className = "iq-opt";
      var lEl = document.createElement("span");
      lEl.className = "iq-l";
      lEl.textContent = AR_LETTERS[i] || String(i + 1);
      var txEl = document.createElement("span");
      txEl.className = "iq-tx";
      txEl.setAttribute("dir", "auto");
      txEl.style.unicodeBidi = "isolate";
      txEl.textContent = txt.trim();
      var inp = document.createElement("input");
      inp.type = "radio";
      inp.name = name;
      inp.value = String(i);
      box.appendChild(lEl);
      box.appendChild(txEl);
      box.appendChild(inp);
      opts.appendChild(box);
    });

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "iq-check";
    btn.textContent = "صحح";

    var fb = document.createElement("div");
    fb.className = "iq-fb";

    var sol = fs.querySelector("details.sol");
    var ansBox = document.createElement("div");
    ansBox.className = "iq-ans";
    ansBox.hidden = true;
    if (sol) {
      var p = document.createElement("p");
      p.setAttribute("dir", "auto");
      p.innerHTML = sol.innerHTML.replace(/<summary[\s\S]*?<\/summary>/i, "");
      ansBox.appendChild(p);
    }

    btn.addEventListener("click", function () {
      var sel = opts.querySelector("input:checked");
      if (!sel) {
        fb.className = "iq-fb bad";
        fb.textContent = "اختار إجابة الأول.";
        return;
      }
      var pick = parseInt(sel.value, 10);
      var all = [].slice.call(opts.querySelectorAll(".iq-opt"));
      all.forEach(function (l, i) {
        l.classList.remove("ok", "bad");
        if (i === correct) l.classList.add("ok");
        else if (i === pick) l.classList.add("bad");
      });
      if (pick === correct) {
        fb.className = "iq-fb good";
        fb.textContent = "✓ صح";
      } else {
        fb.className = "iq-fb bad";
        fb.textContent = "✗ غلط — الإجابة الصح معلّمة بالأخضر";
      }
      ansBox.hidden = false;
    });

    card.appendChild(opts);
    card.appendChild(btn);
    card.appendChild(fb);
    card.appendChild(ansBox);

    var holder = fs.closest(".bank-items") || fs.parentNode;
    fs.parentNode.replaceChild(card, fs);

    if (holder) {
      [].slice.call(holder.querySelectorAll("button.checkQuiz")).forEach(function (b) {
        if (!b.dataset.iqHidden) { b.dataset.iqHidden = "1"; b.style.display = "none"; }
      });
      [].slice.call(holder.querySelectorAll("p.qStatus")).forEach(function (b) {
        if (!b.dataset.iqHidden) { b.dataset.iqHidden = "1"; b.style.display = "none"; }
      });
    }
  }

  function runFields() {
    [].slice.call(document.querySelectorAll("fieldset.question")).forEach(buildFieldset);
  }

  document.addEventListener("bankItemsReady", runFields);
  window.addEventListener("load", runFields);
  setTimeout(runFields, 1200);
  if (document.readyState !== "loading") runFields();
  else document.addEventListener("DOMContentLoaded", runFields);
})();

/* بنك الفيزياء: كروت qcard الجاهزة (اختيار + زر تحقق + إظهار الحل) — نربطها بعد ما تتزرع في الصفحة */
(function () {
  "use strict";
  var LET = ["أ", "ب", "ج", "د"];

  function runQcards() {
    var cards = document.querySelectorAll('article.qcard[data-type="mcq"]');
    if (!cards.length) return;
    var A = null;
    try { A = (typeof ANSWERS !== "undefined") ? ANSWERS : null; } catch (e) { A = null; }

    [].slice.call(cards).forEach(function (card) {
      if (card.dataset.iqBound) return;
      var btn = card.querySelector(".check");
      var verdict = card.querySelector(".verdict");
      if (!btn || !verdict) return;
      card.dataset.iqBound = "1";
      var n = card.dataset.n;
      var opts = [].slice.call(card.querySelectorAll(".opt"));
      var picked = null;
      opts.forEach(function (b) {
        b.addEventListener("click", function () {
          if (card.dataset.locked) return;
          opts.forEach(function (x) { x.classList.remove("sel"); });
          b.classList.add("sel");
          picked = Number(b.dataset.k);
          btn.disabled = false;
        });
      });
      btn.addEventListener("click", function () {
        if (picked === null || card.dataset.locked) return;
        /* الإجابة الصحيحة: من الكارت نفسه (data-answer) لو موجودة، وإلا من خريطة الصفحة القديمة */
        var right = (card.dataset.answer !== undefined && card.dataset.answer !== "")
          ? Number(card.dataset.answer)
          : (A ? A[n] : undefined);
        if (right === undefined || isNaN(right)) return;
        card.dataset.locked = "1";
        opts.forEach(function (b) {
          var k = Number(b.dataset.k);
          if (k === right) b.classList.add("right");
          else if (k === picked) b.classList.add("wrong");
        });
        if (picked === right) {
          verdict.textContent = "إجابة صحيحة ✓";
          verdict.className = "verdict ok";
        } else {
          verdict.textContent = "إجابة غير صحيحة ✗ — الصحيح: " + LET[right];
          verdict.className = "verdict no";
        }
        btn.disabled = true;
      });
    });

    [].slice.call(document.querySelectorAll(".reveal")).forEach(function (b) {
      if (b.dataset.iqBound) return;
      b.dataset.iqBound = "1";
      b.addEventListener("click", function () {
        var sol = b.nextElementSibling;
        if (!sol) return;
        var open = !sol.hidden;
        sol.hidden = open;
        b.textContent = open ? "إظهار الحل النموذجي" : "إخفاء الحل النموذجي";
      });
    });
  }


  /* أرقام الأقسام بتوصل من قاعدة البيانات بصفر لاتيني (0١) — نوحّدها للعربي (٠١) */
  function fixSectionNumbers() {
    var nodes = document.querySelectorAll(".section-number");
    for (var i = 0; i < nodes.length; i += 1) {
      var t = nodes[i].textContent || "";
      var fixed = t.replace(/[0-9]/g, function (d) {
        return String.fromCharCode(0x0660 + Number(d));
      });
      if (fixed !== t) nodes[i].textContent = fixed;
    }
  }

  document.addEventListener("bankItemsReady", fixSectionNumbers);
  window.addEventListener("load", fixSectionNumbers);
  setTimeout(fixSectionNumbers, 1200);
  setTimeout(fixSectionNumbers, 2600);

  document.addEventListener("bankItemsReady", runQcards);
  window.addEventListener("load", runQcards);
  setTimeout(runQcards, 1200);
  setTimeout(runQcards, 2500);
  if (document.readyState !== "loading") runQcards();
  else document.addEventListener("DOMContentLoaded", runQcards);
})();

/* ==========================================================
   «حمّل المزيد» — الصفحة كانت بترسم كل الأسئلة مرة واحدة
   (بنك الفيزياء ٧٨١ سؤال = صفحة طولها ~٥٠٠ ألف بكسل على الموبايل).
   بنعرض أول PER عنصر في كل صندوق، والباقي يظهر على دفعات.
   الترتيب والمحتوى والتصحيح زي ما هما: العناصر مخفية بس، مش محذوفة.
   ========================================================== */
(function () {
  "use strict";

  var PER = 30;
  var LABEL = "حمّل المزيد";

  function arNum(n) {
    return String(n).replace(/[0-9]/g, function (d) {
      return String.fromCharCode(0x0660 + Number(d));
    });
  }

  function kidsOf(box) {
    return [].slice.call(box.children).filter(function (el) {
      return !el.hasAttribute("data-mzk-more-btn");
    });
  }

  function setHidden(el, hide) {
    if (hide) {
      if (el.getAttribute("data-mzk-hid") === "1") return;
      el.setAttribute("data-mzk-hid", "1");
      el.setAttribute("data-mzk-prev-display", el.style.display || "");
      el.style.display = "none";
    } else if (el.getAttribute("data-mzk-hid") === "1") {
      el.removeAttribute("data-mzk-hid");
      el.style.display = el.getAttribute("data-mzk-prev-display") || "";
      el.removeAttribute("data-mzk-prev-display");
    }
  }

  function paginate(box) {
    var kids = kidsOf(box);
    var btn = box.querySelector("[data-mzk-more-btn]");

    if (kids.length <= PER) {
      kids.forEach(function (el) { setHidden(el, false); });
      if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
      box.removeAttribute("data-mzk-shown");
      return;
    }

    var shown = parseInt(box.getAttribute("data-mzk-shown"), 10);
    if (!(shown >= PER)) shown = PER;
    if (shown > kids.length) shown = kids.length;

    /* لو آخر عنصر ظاهر عنوان قسم، نكمّل لحد أول سؤال بعده */
    if (shown < kids.length) {
      var last = kids[shown - 1];
      if (last && /^H[1-6]$/.test(last.tagName) && kids[shown]) shown += 1;
    }

    kids.forEach(function (el, i) { setHidden(el, i >= shown); });
    box.setAttribute("data-mzk-shown", String(shown));

    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("data-mzk-more-btn", "1");
      btn.className = "mzk-more-btn";
    }
    var left = kids.length - shown;
    /* خلص كل حاجة: الزر ملهوش لزمة */
    if (left <= 0) {
      if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
      return;
    }
    btn.textContent = LABEL + " (" + arNum(left) + ")";
    btn.onclick = function () {
      box.setAttribute("data-mzk-shown", String(shown + PER));
      paginate(box);
    };
    if (box.lastElementChild !== btn) box.appendChild(btn);
  }

  function run() {
    [].slice.call(document.querySelectorAll(".bank-items")).forEach(function (box) {
      try { paginate(box); } catch (e) {}
    });
  }

  document.addEventListener("bankItemsReady", function () { setTimeout(run, 80); });
  window.addEventListener("load", function () { setTimeout(run, 200); });
  setTimeout(run, 1400);
  setTimeout(run, 2800);
})();
