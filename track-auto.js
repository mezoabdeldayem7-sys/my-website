/* ==========================================================
 شعبة الطالب — مذكرة
 بتقرا شعبة الحساب من البروفايل وتوري مواده بس في الرئيسية،
 والفلتر بيفضل ظاهر ومتظبط على شعبته (ولو دوس «الكل» يشوف كل حاجة).
 الكروت اللي بتتضاف من لوحة الأدمن (content-live.js) بتتفلتر برضه.
 لو مفيش شعبة (أو مفيش حساب) الصفحة بتفضل زي ما هي: كل المواد.
 ========================================================== */
(function () {
  "use strict";

  var STORE = "mzk.auth.v1";
  var SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
  var SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";
  var VALID = ["sci_general", "lit_general", "sci_azhar", "lit_azhar"];

  var CURRENT = "";      /* شعبة الطالب */
  var RELEASED = false;  /* الطالب دوس على فلتر بنفسه → نسيب الفلتر العادي هو اللي يشتغل */

  function readSession() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return s && s.access_token ? s : null;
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

  function groupOf(track) {
    return track.indexOf("lit_") === 0 ? "lit" : "sci";
  }

  function markButtons(track) {
    var group = groupOf(track);
    document.querySelectorAll(".track-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-filter") === group);
    });
  }

  function filterCards() {
    if (!CURRENT || RELEASED) return;
    var group = groupOf(CURRENT);
    document.querySelectorAll(".subject-card").forEach(function (card) {
      var list = (card.getAttribute("data-tracks") || "").trim();
      if (list) {
        /* كروت الموقع: شعبة الطالب بالظبط (عام/أزهر) */
        card.hidden = list.split(/\s+/).indexOf(CURRENT) === -1;
        return;
      }
      /* كروت لوحة الإدارة: عندها علمي/أدبي بس */
      var t = (card.getAttribute("data-track") || "both").trim();
      card.hidden = !(t === "both" || t === group);
    });
    markButtons(CURRENT);
  }

  function apply(track) {
    if (VALID.indexOf(track) === -1) return;
    CURRENT = track;
    filterCards();

    document.querySelectorAll(".track-btn").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        if (e.isTrusted) { RELEASED = true; return; }   /* الطالب اختار بنفسه */
        setTimeout(filterCards, 0);                     /* كروت اتضافت لوحدها → نرجّع فلتر شعبته */
      });
    });

    var grid = document.querySelector("#subjects .subject-cards");
    if (grid && typeof MutationObserver === "function") {
      new MutationObserver(function () { filterCards(); }).observe(grid, { childList: true });
    }
  }

  function run() {
    var s = readSession();
    if (!s) return;
    var uid = uidFromToken(s.access_token);
    if (!uid) return;
    fetch(SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(uid) + "&select=track", {
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + s.access_token }
    }).then(function (res) { return res.ok ? res.json() : null; })
      .then(function (rows) {
        if (!rows || !rows.length) return;
        apply(rows[0].track);
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
