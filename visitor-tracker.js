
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

/* متصفح المالك أو متصفح الفحص: مفيش أي تسجيل خالص.
   المفتاح بيتحط لما حد يسجل دخول ناجح في admin.html على نفس الـorigin. */
function isOwnerBrowser() {
  try {
    return localStorage.getItem("mezo_owner") === "1";
  } catch (e) {
    return false; /* المتصفح مانع التخزين: نكمل عادي */
  }
}

/* مشاهدة واحدة لكل صفحة في يوم القاهرة الحالي. */
const PAGE_VIEW_STORE_KEY = "pvwin_daily_cairo_day:";

function pageviewSeenToday() {
  try {
    return localStorage.getItem(PAGE_VIEW_STORE_KEY + location.pathname) === cairoToday();
  } catch (e) {
    return false; /* المتصفح مانع التخزين (وضع خاص): نرسل عادي */
  }
}

function markPageviewSeenToday() {
  try {
    localStorage.setItem(PAGE_VIEW_STORE_KEY + location.pathname, cairoToday());
  } catch (e) {}
}

// زائر جديد اليوم؟ نخزن تاريخ آخر يوم في المتصفح، من غير أي بيانات شخصية
function isNewVisitorToday() {
  try {
    const today = cairoToday();
    if (localStorage.getItem("visitor_last_day") === today) return false;
    localStorage.setItem("visitor_last_day", today);
    return true;
  } catch (e) {
    return false;
  }
}

async function recordVisit() {
  // متصفح المالك أو الفحص: مفيش زيارة ولا مشاهدة ولا زائر
  if (isOwnerBrowser()) return;
  // نفس الصفحة اتسجلت النهاردة بتوقيت القاهرة: مفيش إرسال مكرر
  if (pageviewSeenToday()) return;
  markPageviewSeenToday();
  // العدّاد القديم (الإجمالي) زي ما هو
  try {
    await callRpc("record_site_visit", {});
    console.log("تم تسجيل الزيارة بنجاح في Supabase");
  } catch (error) {
    console.error("تعذر تسجيل الزيارة:", error);
  }
  // العدّاد اليومي الجديد، لو فشل مفيش أي تأثير على القديم
  try {
    await callRpc("record_daily_visit", { p_new_visitor: isNewVisitorToday() });
  } catch (error) {
    console.error("تعذر تسجيل الزيارة اليومية:", error);
  }
}

recordVisit();
