#!/usr/bin/env node
/* ==========================================================
   بناء فهرس البحث — مذكرة
   بيمشي على كل صفحات الموقع (ملفات .html) ويطلع ملف واحد
   search-index.json فيه: العنوان، نوع الصفحة، المادة،
   الشعبة، الصف، مقتطف من الشرح، وعناوين الأقسام.

   التشغيل:  node scripts/build-search-index.mjs
   أو:       npm run build:search

   ملاحظات:
   - مش بيلمس أي صفحة، بيقراها بس.
   - صفحات البنوك والاختبارات والملاحق بتدخل بالعنوان بس،
     من غير مقتطف، عشان نص الأسئلة المدفوعة ميتنسخش في ملف عام.
   - الأسئلة نفسها مش هنا: بتتقرا من قاعدة البيانات وقت البحث
     وبنفس صلاحيات الطالب، فالسؤال المقفول مبيظهرش لغير المشترك.
   ========================================================== */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/* بيشتغل من مكانين: جوه scripts/ أو في جذر الموقع */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = fs.existsSync(path.join(HERE, "index.html")) ? HERE : path.resolve(HERE, "..");
const OUT_FILE = path.join(ROOT, "search-index.json");

/* ---------------- الشعب ---------------- */
const T = { sci_general: 1, lit_general: 2, sci_azhar: 4, lit_azhar: 8 };
const ALL = 15;
const AZHAR = T.sci_azhar | T.lit_azhar;
const SCI = T.sci_general | T.sci_azhar;
const LIT = T.lit_general | T.lit_azhar;
const AAM = T.sci_general | T.lit_general;

/* المادة → (الاسم اللي بيظهر في الشيب، الشعب اللي بتشوفها) */
const SUBJECTS = {
  physics: { name: "الفيزياء", m: SCI },
  chemistry: { name: "الكيمياء", m: SCI },
  biology: { name: "الأحياء", m: SCI },
  geology: { name: "الجيولوجيا", m: SCI },
  math: { name: "الرياضيات", m: SCI },
  history: { name: "التاريخ", m: LIT },
  geography: { name: "الجغرافيا", m: LIT },
  statistics: { name: "الإحصاء", m: LIT },
  english: { name: "الإنجليزية", m: ALL },
  islamic: { name: "إسلاميك", m: AZHAR },
  arabic: { name: "اللغة العربية", m: AZHAR },
  "arabic-aam": { name: "العربي (عام)", m: AAM },
  french: { name: "الفرنساوي", m: LIT },
  quran: { name: "القرآن الكريم", m: AZHAR },
  tafsir: { name: "التفسير", m: AZHAR },
  mirath: { name: "الميراث", m: AZHAR },
  hadith: { name: "الحديث", m: AZHAR },
  tawheed: { name: "التوحيد", m: AZHAR },
  fiqh: { name: "الفقه", m: AZHAR },
  sci1: { name: "العلوم المتكاملة", m: ALL },
  labs: { name: "المعامل", m: ALL },
  site: { name: "الموقع", m: ALL },
};

/* ---------------- بادئة اسم الملف → المادة ---------------- */
/* الترتيب مهم: الأطول الأول */
const PREFIX = [
  ["arabic-aam-", "arabic-aam"],
  ["aam-", "arabic-aam"],
  ["islamic-", "islamic"],
  ["biology-", "biology"],
  ["chemistry-", "chemistry"],
  ["geology-", "geology"],
  ["history-", "history"],
  ["geography-", "geography"],
  ["statistics-", "statistics"],
  ["english-", "english"],
  ["french-", "french"],
  ["quran-", "quran"],
  ["tafsir-", "tafsir"],
  ["mirath-", "mirath"],
  ["hadith-", "hadith"],
  ["tawheed-", "tawheed"],
  ["fiqh-", "fiqh"],
  ["math-", "math"],
  ["adab-", "arabic"],
  ["nahw-", "arabic"],
  ["sarf-", "arabic"],
  ["balagha-", "arabic"],
  ["mutalaa-", "arabic"],
  ["inshaa-", "arabic"],
  ["nusus", "arabic"],
  ["arabic-", "arabic"],
  ["sci1", "sci1"],
  ["lab", "labs"],
  ["biology-lab", "labs"],
  ["ch", "physics"],
  ["exam-ch", "physics"],
  ["lesson", "physics"],
  ["electric-current", "physics"],
  ["laws", "physics"],
  ["quantities", "physics"],
  ["question-bank", "physics"],
  ["exams", "physics"],
  ["summary", "physics"],
  ["physics", "physics"],
];

const SINGLE = {
  "physics.html": "physics",
  "chemistry.html": "chemistry",
  "biology.html": "biology",
  "geology.html": "geology",
  "math.html": "math",
  "history.html": "history",
  "geography.html": "geography",
  "statistics.html": "statistics",
  "english.html": "english",
  "arabic.html": "arabic",
  "arabic-aam.html": "arabic-aam",
  "french.html": "french",
  "quran.html": "quran",
  "tafsir.html": "tafsir",
  "mirath.html": "mirath",
  "hadith.html": "hadith",
  "tawheed.html": "tawheed",
  "fiqh.html": "fiqh",
  "sci1.html": "sci1",
  "adab.html": "arabic",
  "nahw.html": "arabic",
  "sarf.html": "arabic",
  "balagha.html": "arabic",
  "mutalaa.html": "arabic",
  "inshaa.html": "arabic",
  "banks.html": "site",
  "booklets-all.html": "site",
  "booklets-sec2.html": "site",
  "grade1.html": "site",
  "grade2.html": "site",
};

/* صفحات مش بتاعة مادة معينة */
const SITE_PAGES = new Set([
  "index.html", "setting.html", "account.html", "translator.html", "mushaf.html",
  "teachers.html", "booklets.html", "what-you-get.html", "lab.html", "lap.html",
  "biology-lab.html", "lab-modern.html", "mutashabihat.html", "search.html",
]);

/* صفحات مش بتدخل الفهرس */
const SKIP = new Set(["admin.html", "auth.html", "maintenance.html", "404.html", "signed-out.html", "logout.html", "googlea961bcb826c26c94.html"]);

/* ---------------- نوع الصفحة ---------------- */
function kindOf(file) {
  const f = file.toLowerCase();
  if (/-question-bank\.html$/.test(f) || f === "question-bank.html") return "bank";
  if (/(^|-)exams?\.html$/.test(f) || /-exam-?\d*\.html$/.test(f) || /^exam-ch\d/.test(f)) return "exam";
  if (/-summary\.html$/.test(f)) return "summary";
  if (/-summaries\.html$/.test(f)) return "material";
  if (/-questions\.html$/.test(f)) return "material";
  if (/-map\.html$/.test(f) || /-mindmap\.html$/.test(f)) return "material";
  if (/-laws\.html$/.test(f)) return "material";
  if (/-lessons\.html$/.test(f)) return "material";
  if (/-terms\.html$/.test(f) || /-quantities\.html$/.test(f)) return "material";
  if (/(^|-)l\d+(-|\.html$)/.test(f) || /-ch\d+-l\d+/.test(f)) return "lesson";
  if (/^lesson\d/.test(f) || f === "electric-current.html") return "lesson";
  if (/^ch\d+\.html$/.test(f)) return "material";        /* صفحة باب */
  if (/^[a-z-]+\.html$/.test(f)) return "material";      /* صفحة قسم */
  return "material";
}

/* ---------------- تنظيف النص ---------------- */
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", mdash: "—", ndash: "–", hellip: "…" };

function stripHtml(html) {
  let s = html;
  s = s.replace(/<script[\s\S]*?<\/script>/gi, " ");
  s = s.replace(/<style[\s\S]*?<\/style>/gi, " ");
  s = s.replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");
  s = s.replace(/<!--[\s\S]*?-->/g, " ");
  s = s.replace(/<(header|nav|footer)[\s\S]*?<\/\1>/gi, " ");
  s = s.replace(/<br\s*\/?>/gi, " ");
  s = s.replace(/<\/(p|div|li|h[1-6]|tr|section)>/gi, " ");
  /* تاج بيحترم علامات التنصيص جوه الخصائص (مش بيتقطع عند أول >) */
  s = s.replace(/<[a-zA-Z][^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*>/g, " ");
  s = s.replace(/<[^>]*>/g, " ");
  s = s.replace(/"?>/g, " ");
  s = s.replace(/&([a-z]+);/gi, (m, k) => ENT[k.toLowerCase()] ?? " ");
  s = s.replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(Number(d)));
  s = s.replace(/[\u064B-\u0652\u0670]/g, "");          /* التشكيل بيتشال من المقتطف */
  return s.replace(/\s+/g, " ").trim();
}

function headingsOf(html) {
  const out = [];
  const re = /<h([23])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let m;
  while ((m = re.exec(html))) {
    const t = stripHtml(m[2]);
    if (t && t.length > 2 && t.length < 120 && !out.includes(t)) out.push(t);
    if (out.length >= 8) break;
  }
  return out.join(" · ");
}

function excerptOf(html, kind) {
  if (kind === "bank" || kind === "exam") return "";      /* نص الأسئلة مبيتنسخشش */
  const body = /<main[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  let raw = body ? body[1] : html;
  /* المقتطف يبدأ بعد العنوان الرئيسي، مش من شريط الرجوع */
  const h1 = raw.search(/<\/h1>/i);
  if (h1 > -1) raw = raw.slice(h1 + 5);
  return stripHtml(raw).slice(0, 320);
}

/* ---------------- خريطة أسماء الصفحات من لوحة الأدمن ---------------- */
function pageNameMap() {
  const map = {};
  const p = path.join(ROOT, "admin.html");
  if (!fs.existsSync(p)) return map;
  const h = fs.readFileSync(p, "utf8");
  const i = h.search(/"[\w-]+\.html":\s*"/);
  if (i < 0) return map;
  const start = h.lastIndexOf("{", i);
  let depth = 0, end = -1;
  for (let k = start; k < h.length; k++) {
    if (h[k] === "{") depth++;
    else if (h[k] === "}") { depth--; if (!depth) { end = k; break; } }
  }
  if (end < 0) return map;
  const block = h.slice(start, end + 1);
  const re = /"([^"]+\.html)":\s*"((?:[^"\\]|\\.)*)"/g;
  let m;
  while ((m = re.exec(block))) {
    try { map[m[1]] = JSON.parse('"' + m[2] + '"'); } catch { map[m[1]] = m[2]; }
  }
  return map;
}

function cleanTitle(raw, subjectName) {
  let t = String(raw || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ").replace(/\s+/g, " ").trim();
  t = t.replace(/\s*[|·•]\s*منصة مذكرة\s*$/,"").trim();
  t = t.replace(/\s*[-–—|·•]\s*مذكرة\s*$/,"").trim();
  const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (subjectName) {
    t = t.replace(new RegExp("\\s*[-–—|·]\\s*" + esc(subjectName) + "\\s*$"), "").trim();
  }
  return t;
}

/* ---------------- المادة والصف ---------------- */
function subjectOf(file) {
  if (SINGLE[file]) return SINGLE[file];
  if (SITE_PAGES.has(file)) return "site";
  for (const [pre, sub] of PREFIX) {
    if (file.startsWith(pre)) return sub;
  }
  return null;
}

function gradeOf(file) {
  return /^sci1/.test(file) ? "g1" : "g3";
}

/* ---------------- التنفيذ ---------------- */
const files = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html") && !SKIP.has(f)).sort();
const names = pageNameMap();
const pages = [];
const unknown = [];

for (const file of files) {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  const sub = subjectOf(file);
  if (!sub) { unknown.push(file); continue; }
  const meta = SUBJECTS[sub] || SUBJECTS.site;
  const kind = kindOf(file);
  const titleTag = (/<title>([\s\S]*?)<\/title>/i.exec(html) || [, ""])[1];
  const title = cleanTitle(names[file] || stripHtml(titleTag) || file, meta.name);
  const desc = (/<meta\s+name="description"\s+content="([^"]*)"/i.exec(html) || [, ""])[1];
  let excerpt = excerptOf(html, kind);
  if (excerpt.length < 90 && desc) excerpt = stripHtml(desc);   /* صفحة بيتبني نصها بالجافاسكريبت */
  if (excerpt.length < 90) excerpt = "";
  pages.push({
    u: file,
    t: title.slice(0, 140),
    k: kind,
    s: sub,
    m: meta.m,
    g: gradeOf(file),
    x: excerpt,
    h: kind === "bank" || kind === "exam" ? "" : headingsOf(html).slice(0, 220),
  });
}

if (unknown.length) {
  console.error("⚠️  صفحات مش عارف مادتها (ضيفها في PREFIX أو SINGLE):");
  for (const u of unknown) console.error("   " + u);
}

const payload = {
  v: 2,
  built: new Date().toISOString(),
  count: pages.length,
  subjects: Object.fromEntries(Object.entries(SUBJECTS).map(([k, v]) => [k, v.name])),
  pages,
};
const outFile = OUT_FILE;
fs.writeFileSync(outFile, JSON.stringify(payload), "utf8");

const byKind = {};
for (const p of pages) byKind[p.k] = (byKind[p.k] || 0) + 1;
const kb = (fs.statSync(outFile).size / 1024).toFixed(0);
console.log(`✅ الفهرس اتحدث: ${pages.length} صفحة → search-index.json (${kb} KB)`);
console.log("   " + Object.entries(byKind).map(([k, n]) => `${k}: ${n}`).join(" · "));
if (unknown.length) process.exitCode = 1;
