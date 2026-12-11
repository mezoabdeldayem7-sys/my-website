// تتبع التقدم في المذاكرة - بيتحفظ على جهاز الطالب (localStorage) من غير حساب
(function () {
  "use strict";
  var DONE_KEY = "study.done", LAST_KEY = "study.last";
  var TOTAL = 28; // درسان فيزياء + 8 فصول تاريخ + 18 درس أحياء

  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function done() { return read(DONE_KEY, {}); }
  function countDone() { var d = done(), n = 0; for (var k in d) if (d[k]) n++; return n; }

  var css = document.createElement("style");
  css.textContent =
    ".pg-done{display:inline-flex;align-items:center;gap:6px;margin-top:10px;padding:8px 14px;border-radius:11px;border:1px solid var(--border,rgba(231,189,69,.3));background:transparent;color:var(--text,#f5f5f5);font:inherit;font-size:14px;font-weight:bold;cursor:pointer}" +
    ".pg-done[aria-pressed=true]{background:#1f8a4c;border-color:#1f8a4c;color:#fff}" +
    ".pg-bar{max-width:1100px;margin:18px auto;padding:14px 18px;border-radius:14px;border:1px solid var(--border,rgba(231,189,69,.3));color:var(--text,#f5f5f5);font-weight:bold}" +
    ".pg-track{height:8px;border-radius:99px;background:rgba(128,128,128,.25);margin-top:10px;overflow:hidden}" +
    ".pg-fill{height:100%;background:var(--gold,#e7bd45);width:0;transition:width .3s}" +
    ".pg-isdone{outline:2px solid #1f8a4c}#resume-btn[hidden]{display:none}";
  document.head.appendChild(css);

  function titleOf(a) {
    var box = a.closest("article") || a.parentNode;
    var h = box && box.querySelector("h3");
    return h ? h.innerHTML.replace(/<br\s*\/?>/gi, " - ").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim() : "";
  }

  function init() {
    var links = document.querySelectorAll("a.lesson-link, a.card-link[href^='history-chapter']");
    if (links.length) {
      var bar = document.createElement("div");
      bar.className = "pg-bar";
      bar.innerHTML = '<span class="pg-text"></span><div class="pg-track"><div class="pg-fill"></div></div>';
      var first = links[0], anchor = first.closest("details") || first.closest(".cards") || first.parentNode;
      anchor.parentNode.insertBefore(bar, anchor);
      var btns = [];
      var update = function () {
        var d = done(), n = 0;
        btns.forEach(function (o) {
          var on = !!d[o.href]; if (on) n++;
          o.btn.setAttribute("aria-pressed", on ? "true" : "false");
          o.btn.textContent = on ? "✓ تم" : "علّم كـ تم";
          var box = o.a.closest("article"); if (box) box.classList.toggle("pg-isdone", on);
        });
        bar.querySelector(".pg-text").textContent = "تقدمك هنا: " + n + " من " + btns.length;
        bar.querySelector(".pg-fill").style.width = (btns.length ? n * 100 / btns.length : 0) + "%";
      };
      Array.prototype.forEach.call(links, function (a) {
        var href = a.getAttribute("href");
        var btn = document.createElement("button");
        btn.type = "button"; btn.className = "pg-done";
        btn.addEventListener("click", function () {
          var d = done(); d[href] = !d[href]; write(DONE_KEY, d); update();
        });
        a.parentNode.insertBefore(btn, a.nextSibling);
        btn.style.marginInlineStart = "8px";
        a.addEventListener("click", function () { write(LAST_KEY, { href: href, title: titleOf(a) }); });
        btns.push({ a: a, href: href, btn: btn });
      });
      update();
    }

    var resume = document.getElementById("resume-btn");
    if (resume) {
      var last = read(LAST_KEY, null);
      if (last && /^[\w-]+\.html$/.test(last.href)) {
        resume.href = last.href;
        resume.textContent = "كمّل من حيث وقفت ←";
        if (last.title) resume.title = last.title;
        resume.hidden = false;
      }
      var n = countDone();
      if (n > 0) {
        var s = document.createElement("div");
        s.style.cssText = "margin-top:14px;font-weight:bold;opacity:.85";
        s.textContent = "أنجزت " + n + " من " + TOTAL + " دروس وفصول";
        resume.parentNode.parentNode.appendChild(s);
      }
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
