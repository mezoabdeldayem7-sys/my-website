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
      card.dataset.track = s.track || "both";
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
