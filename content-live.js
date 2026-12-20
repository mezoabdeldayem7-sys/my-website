/* المواد اللي بتتضاف من لوحة الأدمن (جدول content_items) بتظهر في شبكة المواد بالصفحة الرئيسية.
   بتقرا بس اللي حالته «منشور»، ولو Supabase مش متاح الصفحة بتشتغل عادي من غيرها. */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

import { safeContentLink } from "./safe-content-link.js";
import { settingsReady, underMaintenance } from "./site-runtime-settings.js?v=1";

const SB_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";
const SB_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";

const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* مقارنة اللينكات بشكل موحّد (من غير # أو ? أو / في الآخر) */
const normLink = (u) => {
  try {
    const x = new URL(u, location.href);
    return (x.origin + x.pathname).replace(/\/+$/, "");
  } catch (e) { return ""; }
};

/* الشعبة في لوحة الأدمن: الأربع شعب + «الاتنين» (يعني الأربعة كلهم) */
const TRACK_MAP = {
  sci_general: ["sci_general"],
  lit_general: ["lit_general"],
  sci_azhar: ["sci_azhar"],
  lit_azhar: ["lit_azhar"],
  both: ["sci_general", "lit_general", "sci_azhar", "lit_azhar"],
  /* قيم قديمة من النظام الثلاثي */
  sci: ["sci_general", "sci_azhar"],
  lit: ["lit_general", "lit_azhar"]
};
const tracksOf = (v) => {
  const raw = String(v || "both").trim().toLowerCase();
  if (!raw || raw === "both" || raw === "all") return TRACK_MAP.both.slice();
  if (TRACK_MAP[raw]) return TRACK_MAP[raw].slice();
  const out = [];
  raw.split(/[\s,]+/).filter(Boolean).forEach(p => {
    (TRACK_MAP[p] || []).forEach(t => { if (out.indexOf(t) === -1) out.push(t); });
  });
  return out.length ? out : TRACK_MAP.both.slice();
};
const systemOf = (tracks) => {
  const hasGen = tracks.some(t => t.indexOf("_general") !== -1);
  const hasAzh = tracks.some(t => t.indexOf("_azhar") !== -1);
  return hasGen && hasAzh ? "both" : (hasAzh ? "azhar" : "general");
};
const branchOf = (tracks) => {
  const hasSci = tracks.some(t => t.indexOf("sci_") === 0);
  const hasLit = tracks.some(t => t.indexOf("lit_") === 0);
  return hasSci && hasLit ? "both" : (hasSci ? "sci" : "lit");
};

(async function () {
  const grid = document.querySelector("#subjects .subject-cards");
  if (!grid || underMaintenance(await settingsReady)) return;
  try {
    const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const { data, error } = await sb
      .from("content_items")
      .select("id,title,page_url,track,status,sort_order")
      .eq("kind", "subject")
      .eq("status", "published")
      .order("sort_order", { ascending: true });
    if (error || !data || !data.length) return;

    const existing = new Set(
      Array.from(grid.querySelectorAll(".subject-card h3")).map(h => h.textContent.trim())
    );
    /* كمان: مفيش كارت جديد لو الصفحة نفسها موجودة بالفعل في الشبكة */
    const existingLinks = new Set(
      Array.from(grid.querySelectorAll(".subject-card a[href]")).map(a => normLink(a.getAttribute("href"))).filter(Boolean)
    );
    let added = 0;
    data.forEach(s => {
      const title = (s.title || "").trim();
      const href = safeContentLink(s.page_url);
      const hrefKey = normLink(href);
      if (!title || !href || !hrefKey || existing.has(title) || existingLinks.has(hrefKey)) return;
      const card = document.createElement("article");
      card.className = "card subject-card";
      const tracks = tracksOf(s.track);
      card.dataset.tracks = tracks.join(" ");
      card.dataset.track = tracks.length === 4 ? "both" : (tracks[0].indexOf("sci_") === 0 ? "sci" : "lit");
      card.dataset.system = systemOf(tracks);
      card.dataset.branch = branchOf(tracks);
      card.innerHTML =
        '<div class="card-icon">📘</div>' +
        "<h3>" + esc(title) + "</h3>" +
        "<p>" + esc("قسم مضاف من لوحة الإدارة.") + "</p>" +
        '<a class="card-link" href="' + esc(href) + '">دخول القسم ←</a>';
      grid.appendChild(card);
      existing.add(title);
      existingLinks.add(hrefKey);
      added++;
    });
    if (!added) return;
    /* إعادة تطبيق فلتر المسار المختار على الكروت الجديدة */
    const active = document.querySelector(".track-btn.active");
    if (active) active.click();
  } catch (e) {
    /* الصفحة بتشتغل عادي لو الاتصال بـ Supabase فشل */
  }
})();
