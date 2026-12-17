#!/usr/bin/env node
/*
  توليد sitemap.xml لكل صفحات الموقع الحيّة.

  التشغيل من جذر الريبو:   node generate-sitemap.mjs

  بيمشي على كل ملفات .html في الجذر، ويستثني:
    - admin.html و biology-v2.html (ثابتين في EXCLUDE)
    - أي صفحة فيها <meta name="robots" ... noindex>
    - ملفات تحقق الدومين (اسمها Google site verification) اللي مش صفحات
  و lastmod بيتاخد من تاريخ آخر كوميت لكل ملف في git.
*/

import { execSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const BASE = "https://mezoabdeldayem7-sys.github.io/my-website/";
const EXCLUDE = new Set(["admin.html", "biology-v2.html"]);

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

const isNoIndex = (html) =>
  /<meta[^>]+name=["']robots["'][^>]*>/i.test(html) &&
  /noindex/i.test(html.match(/<meta[^>]+name=["']robots["'][^>]*>/i)[0]);

const files = readdirSync(".")
  .filter((f) => f.endsWith(".html"))
  .sort();

const dates = gitLastModified();
const urls = [];

for (const f of files) {
  if (EXCLUDE.has(f)) continue;
  const html = readFileSync(f, "utf8");
  if (isNoIndex(html)) continue;
  if (!/<html[\s>]/i.test(html)) continue; // ملفات تحقق الدومين مش صفحات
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
console.log(`sitemap.xml: ${urls.length} صفحة من ${files.length} ملف html`);
