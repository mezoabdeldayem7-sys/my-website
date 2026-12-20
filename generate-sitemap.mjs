#!/usr/bin/env node
/*
  توليد sitemap.xml للصفحات المفتوحة للقراءة بس.

  التشغيل من جذر الريبو:   node generate-sitemap.mjs

  الصفحة «المفتوحة» هي اللي بتعلّم نفسها في وسم الحارس:
      <script src="guard.js?v=2" data-access="public">
  يعني الصفحات المقفولة (البنوك المدفوعة، الاختبارات، صفحات الأسئلة،
  الحساب والإدارة) مش بتدخل الـsitemap تلقائيًا، ومش محتاجين قائمة استثناءات.

  ولسه بنستثني:
    - أي صفحة فيها <meta name="robots" ... noindex>
    - ملفات تحقق الدومين (اسمها Google site verification) اللي مش صفحات
    - صفحات التحويل (meta refresh) اللي بتودّي على صفحة تانية
  و lastmod بيتاخد من تاريخ آخر كوميت لكل ملف في git.
*/

import { execSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const BASE = "https://mezoabdeldayem7-sys.github.io/my-website/";

function gitLastModified() {
  // كوميت واحد لكل ملف: بنقرا سجل الاسم/التاريخ مرة واحدة
  const map = new Map();
  let out = "";
  try {
    out = execSync("git log --name-only --pretty=format:%cI", {
      maxBuffer: 512 * 1024 * 1024,
      encoding: "utf8",
    });
  } catch (e) {
    return map;
  }
  let currentDate = null;
  for (const raw of out.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (/^\d{4}-\d{2}-\d{2}T/.test(line)) {
      currentDate = line; // أحدث كوميت بييجي الأول، فأول تاريخ بنشوفه للملف هو الصح
      continue;
    }
    if (currentDate && !map.has(line)) map.set(line, currentDate);
  }
  return map;
}

const isNoIndex = (html) => {
  const m = html.match(/<meta[^>]+name=["']robots["'][^>]*>/i);
  return !!(m && /noindex/i.test(m[0]));
};
const isPublic = (html) => /<script[^>]+src=["']guard\.js[^"']*["'][^>]*data-access=["']public["']/i.test(html);
const isRedirect = (html) => /http-equiv=["']refresh["']/i.test(html);

const files = readdirSync(".")
  .filter((f) => f.endsWith(".html"))
  .sort();

const dates = gitLastModified();
const urls = [];

for (const f of files) {
  const html = readFileSync(f, "utf8");
  if (!/<html[\s>]/i.test(html)) continue; // ملفات تحقق الدومين مش صفحات
  if (!isPublic(html)) continue;
  if (isNoIndex(html)) continue;
  if (isRedirect(html)) continue;
  urls.push({ loc: BASE + encodeURI(f), lastmod: dates.get(f) || null });
}

const body = urls
  .map(({ loc, lastmod }) => {
    const lm = lastmod ? `\n    <lastmod>${lastmod.slice(0, 10)}</lastmod>` : "";
    return `  <url>\n    <loc>${loc}</loc>${lm}\n  </url>`;
  })
  .join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`;

writeFileSync("sitemap.xml", xml);
console.log(`sitemap.xml: ${urls.length} صفحة مفتوحة من ${files.length} ملف html`);
