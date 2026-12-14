(function () {
  "use strict";
  var KEY = "examBest_v1";
  var best = {};
  try { best = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { best = {}; }

  var ar = "لسه مفيش نتيجة — جرّب أول مرة";
  var en = "No score yet — take it once";

  document.querySelectorAll(".ebest[data-ch]").forEach(function (node) {
    var ch = node.getAttribute("data-ch");
    var rec = best[ch];
    var isEn = (window.getSiteLang ? window.getSiteLang() : "ar") === "en";
    if (rec && typeof rec.pct === "number") {
      node.classList.add("has");
      node.innerHTML = (isEn ? "Best score: " : "أفضل نتيجة: ") + "<b>" + rec.pct + "%</b>" +
        " <span>(" + rec.score + "/" + rec.total + ")</span>";
    } else {
      node.textContent = isEn ? en : ar;
    }
  });

  window.addEventListener("site:lang", function () {
    var isEn = (window.getSiteLang ? window.getSiteLang() : "ar") === "en";
    document.querySelectorAll(".ebest[data-ch]").forEach(function (node) {
      var rec = best[node.getAttribute("data-ch")];
      if (rec && typeof rec.pct === "number") {
        node.innerHTML = (isEn ? "Best score: " : "أفضل نتيجة: ") + "<b>" + rec.pct + "%</b>" +
          " <span>(" + rec.score + "/" + rec.total + ")</span>";
      } else {
        node.textContent = isEn ? en : ar;
      }
    });
  });
})();
