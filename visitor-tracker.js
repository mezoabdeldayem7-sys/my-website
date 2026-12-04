
const SUPABASE_URL = "https://zfxxvxoysxfmpyywtwpv.supabase.co";

const SUPABASE_KEY = "sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp";

async function recordVisit() {
  try {
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/rpc/record_site_visit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_KEY,
          "Authorization": `Bearer ${SUPABASE_KEY}`
        },
        body: "{}"
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(error);
    }

    console.log("تم تسجيل الزيارة بنجاح في Supabase");
  } catch (error) {
    console.error("تعذر تسجيل الزيارة:", error);
  }
}

recordVisit();
