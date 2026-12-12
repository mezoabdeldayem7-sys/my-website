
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

/* مدة عدم تكرار حساب المشاهدة لنفس الصفحة، بالدقايق. غيّر الرقم ده بس لو مطلوب وقت تاني. */
const PAGE_VIEW_WINDOW_MINUTES = 30;
const PAGE_VIEW_WINDOW_MS = PAGE_VIEW_WINDOW_MINUTES * 60 * 1000;
const PAGE_VIEW_STORE_KEY = "pvwin_daily:";

/* المشاهدة بتتحسب مرة واحدة لنفس الصفحة من نفس المتصفح كل ٣٠ دقيقة */
function pageviewSeenRecently() {
  try {
    const raw = localStorage.getItem(PAGE_VIEW_STORE_KEY + location.pathname);
    if (!raw) return false;
    const [day, ts] = String(raw).split("|");
    if (day !== cairoToday()) return false; /* يوم جديد = مشاهدة جديدة */
    const last = Number(ts);
    if (!isFinite(last)) return false;
    return (Date.now() - last) < PAGE_VIEW_WINDOW_MS;
  } catch (e) {
    return false; /* المتصفح مانع التخزين (وضع خاص): نرسل عادي */
  }
}

function markPageviewSeen() {
  try {
    localStorage.setItem(PAGE_VIEW_STORE_KEY + location.pathname, cairoToday() + "|" + String(Date.now()));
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
  // نفس الصفحة من نفس المتصفح خلال آخر ٣٠ دقيقة: مفيش أي إرسال خالص
  if (pageviewSeenRecently()) return;
  markPageviewSeen();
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
