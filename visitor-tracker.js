/* ==========================================================
   عدّاد الزوار — مذكرة
   قواعد العدّ (بطلب ميزو، ٢٦ ديسمبر ٢٠٢٦):
   - الزائر بيتحسب **مرة واحدة في اليوم** (بتوقيت القاهرة) مهما فتح
     صفحات أو رجع لنفس الصفحة. مش زيارة لكل صفحة.
   - الطالب اللي داخل بحسابه بيتحسب زائر واحد في اليوم برضه.
   - حساب الأدمن مابيتحسبش خالص، من أي متصفح: بنعرف الحساب من
     admin_users (سوبابيز) وكمان من علامة لوحة التحكم على المتصفح.
   - متصفح ?nolog=1 أو متصفح المالك مابيتحسبش (زي الأول).
   المفتاح اللي هنا هو المفتاح العام (publishable) بس.
   ========================================================== */


/* ==========================================================
   حماية العدّاد: مفيش أي تسجيل إلا من دومين الموقع نفسه.
   أي صفحة من ملف محلي (localhost / file://) أو من دومين تاني
   مش بتسجل ولا بتبعت حاجة، عشان صفحات المعاينة متتحسبش زوار.
   و?nolog=1 (أو العلم المحفوظ) = مفيش تسجيل خالص.
   لو الموقع اتنقل لدومين جديد، ضيفه في MZK_SITE_HOSTS.
   ========================================================== */
var MZK_SITE_HOSTS = ["mezoabdeldayem7-sys.github.io"];

function analyticsAllowed() {
  try {
    var host = String(location.hostname || "").toLowerCase();
    if (MZK_SITE_HOSTS.indexOf(host) === -1) return false;
    if (/[?&]nolog=1(?:&|$)/.test(location.search || "")) return false;
    if (localStorage.getItem("mezo_nolog") === "1") return false;
    return true;
  } catch (e) { return false; }
}

const SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";

const SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";

async function callRpc(name, body) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`
    },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(await response.text());
}

// تاريخ اليوم بتوقيت القاهرة (yyyy-mm-dd)
function cairoToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
}

/* ==========================================================
   ?nolog=1 : المتصفح ده مش زائر (متصفح الفحص أو متصفح المالك)
   ?nolog=0 : إلغاء التعليم والرجوع للعدّ العادي
   التعليم بيتحفظ في المتصفح، والباراميتر بيتشال من العنوان
   ========================================================== */
const NOLOG_KEY = "mezo_nolog";

function nologParam() {
  try {
    const m = /[?&]nolog=([01])(?:&|$)/.exec(location.search || "");
    return m ? m[1] : null;
  } catch (e) {
    return null;
  }
}

function isNologBrowser() {
  try {
    return localStorage.getItem(NOLOG_KEY) === "1";
  } catch (e) {
    return false;
  }
}

/* يطبّق الباراميتر لو موجود: يثبّت/يلغي العلم ويشيل الباراميتر من العنوان */
function applyNologParam() {
  const flag = nologParam();
  if (flag === null) return;
  try {
    if (flag === "0") localStorage.removeItem(NOLOG_KEY);
    else localStorage.setItem(NOLOG_KEY, "1");
  } catch (e) {}
  try {
    const params = new URLSearchParams(location.search);
    params.delete("nolog");
    const q = params.toString();
    const clean = location.pathname + (q ? "?" + q : "") + (location.hash || "");
    history.replaceState(null, "", clean);
  } catch (e) {}
}

/* الباراميتر بيتقري قبل ما يتشال من العنوان */
const INITIAL_NOLOG = nologParam();

applyNologParam();

/* متصفح المالك أو متصفح الفحص: مفيش أي تسجيل خالص.
   المفتاح بيتحط لما حد يسجل دخول ناجح في admin.html على نفس الـorigin.
   وكمان لو المتصفح متعلّم بـ?nolog=1 (أو الباراميتر موجود في اللينك الحالي). */
function isOwnerBrowser() {
  if (INITIAL_NOLOG !== null) return true; /* الصفحة اللي فيها الباراميتر نفسه متتعدش */
  if (isNologBrowser()) return true;
  try {
    return localStorage.getItem("mezo_owner") === "1";
  } catch (e) {
    return false; /* المتصفح مانع التخزين: نكمل عادي */
  }
}

/* ---------------- جلسة الطالب الحالية ---------------- */
const SESSION_STORE = "mzk.auth.v1";

function readSession() {
  try {
    let raw = null;
    try { raw = localStorage.getItem(SESSION_STORE); } catch (e) { raw = null; }
    if (!raw) { try { raw = sessionStorage.getItem(SESSION_STORE); } catch (e2) { raw = null; } }
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s && s.access_token ? s : null;
  } catch (e) {
    return null;
  }
}

/* هل المتصفح ده متصفح أدمن؟
   ١) علامة لوحة التحكم على نفس الـorigin (mezo_owner) — فوق في isOwnerBrowser.
   ٢) أي جلسة سوبابيز بتاعة اللوحة (sb-...-auth-token) متخزنة على المتصفح.
   ٣) الجلسة الحالية للطالب: لو الـuser_id موجود في admin_users يبقى أدمن. */
const ADMIN_DAY_KEY = "visit_admin_browser_day";

async function isAdminBrowser() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /^sb-.*-auth-token$/.test(k)) return true;
    }
  } catch (e) {}

  const s = readSession();
  const uid = s && s.user && s.user.id;
  if (!uid) return false;

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/admin_users?select=user_id&user_id=eq.${encodeURIComponent(uid)}`,
      { headers: { "apikey": SUPABASE_KEY, "Authorization": `Bearer ${s.access_token}` } }
    );
    if (!res.ok) return false;
    const rows = await res.json();
    return Array.isArray(rows) && rows.length > 0;
  } catch (e) {
    return false;
  }
}

/* ---------------- مرة واحدة في اليوم لكل متصفح ---------------- */
const VISIT_DAY_KEY = "visit_counted_day_cairo";

function alreadyCountedToday() {
  try {
    return localStorage.getItem(VISIT_DAY_KEY) === cairoToday();
  } catch (e) {
    return false; /* المتصفح مانع التخزين (وضع خاص): نرسل عادي */
  }
}

function markCountedToday() {
  try {
    localStorage.setItem(VISIT_DAY_KEY, cairoToday());
  } catch (e) {}
}

/* هل المتصفح داخل بحساب؟ (جلسة الموقع أو جلسة سوبابيز) */
function hasAccount() {
  if (readSession()) return true;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /^sb-.*-auth-token$/.test(k)) return true;
    }
  } catch (e) {}
  return false;
}

/* عدّاد منفصل: الزوار اللي دخلوا اللينك من غير حساب.
   بيتحسب مرة واحدة في اليوم لكل متصفح، ومابيتحسبش لأي حد داخل بحساب.
   التعليم بيتحفظ قبل الإرسال عشان مايتحسبش مرتين لو الكود اتنفذ أكتر من مرة. */
const ANON_DAY_KEY = "anon_visitor_day_cairo";

async function recordAnonVisit() {
  if (!analyticsAllowed()) return;
  try {
    if (hasAccount()) return;
    if (localStorage.getItem(ANON_DAY_KEY) === cairoToday()) return;
    localStorage.setItem(ANON_DAY_KEY, cairoToday());
    await callRpc("track_anon_visit", {});
  } catch (error) {
    /* العدّاد الإضافي مايلزمش الصفحة: نتجاهل بهدوء */
  }
}

function adminBrowserToday() {
  try {
    return localStorage.getItem(ADMIN_DAY_KEY) === cairoToday();
  } catch (e) {
    return false;
  }
}

function markAdminBrowserToday() {
  try {
    localStorage.setItem(ADMIN_DAY_KEY, cairoToday());
  } catch (e) {}
}

async function recordVisit() {
  if (!analyticsAllowed()) return;
  // متصفح المالك أو الفحص: مفيش زيارة ولا مشاهدة ولا زائر
  if (isOwnerBrowser()) return;

  // الزائر اتحسب النهاردة (بتوقيت القاهرة): مفيش أي إرسال تاني
  if (alreadyCountedToday()) return;

  // متصفح أدمن: مابيتحسبش خالص. بنعلّمه لليوم عشان ما نكررش السؤال كل صفحة.
  if (adminBrowserToday()) return;
  if (await isAdminBrowser()) {
    markAdminBrowserToday();
    return;
  }

  // زيارة واحدة للزائر في اليوم: مش مشاهدة لكل صفحة
  try {
    await callRpc("record_daily_visit", { p_new_visitor: true });
  } catch (error) {
    console.error("تعذر تسجيل الزيارة اليومية:", error);
    return; // من غير تعليم: نحاول تاني في الصفحة اللي بعدها
  }
  markCountedToday();

  // العدّاد القديم (الإجمالي) زي ما هو، مرة واحدة برضه
  try {
    await callRpc("record_site_visit", {});
  } catch (error) {
    console.error("تعذر تسجيل الزيارة:", error);
  }
}

// عدّاد الزوار من غير حساب: مستقل تمامًا عن العدادات العادية
recordAnonVisit();

import("./site-runtime-settings.js?v=1").then(async runtime => {
  if (!runtime.underMaintenance(await runtime.settingsReady)) recordVisit();
}).catch(recordVisit);
