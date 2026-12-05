// Supabase Edge Function: تصحيح صورة حل الطالب (تقدير تقريبي + تغذية راجعة)
// غير منشورة (deploy) — للاستخدام لاحقًا فقط.
//
// المدخلات (multipart/form-data):
//   image        : ملف الصورة (jpg/png/webp)
//   question_id  : رقم السؤال (مثال "41")
// المخرجات (JSON): { "grade": 0-10, "feedback": "..." , "confidence": "low|medium|high" }
//
// الأسرار المطلوبة (تُضبط من لوحة Supabase: Settings > Edge Functions > Secrets):
//   AI_API_KEY  مفتاح المزوّد (لا يُكتب في كود الواجهة أبدًا)
//   AI_MODEL    اختياري، الافتراضي gpt-4o-mini
//   AI_BASE_URL اختياري، الافتراضي https://api.openai.com/v1

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// نص الحل النموذجي المختصر لكل سؤال — يُستخدم كمرجع للتقدير.
// أضف بقية الأسئلة هنا لاحقًا.
const MODEL_ANSWERS: Record<string, string> = {
  "39": "Q = Ne = 7.5e19*1.6e-19 = 12 C ; I = Q/t = 12/5 = 2.4 A ; V = IR = 2.4*10 = 24 V",
  "40": "ΔV = 28-4 = 24 V ; R = ΔV/I = 24/3 = 8 Ω ; W = QΔV = 5*24 = 120 J",
  "41": "Q = 96 C ; t = 240 s ; I = 0.4 A ; P = VI = 8 W ; W = Pt = 1920 J",
  "42": "P = 720/30 = 24 W ; V = P/I = 12 V ; R = V/I = 6 Ω",
  "43": "t = 900 s ; P = 162000/900 = 180 W ; V = sqrt(P R) = 92.95 V ; I = V/R ≈ 1.94 A",
  "44": "slope = ΔR/Δℓ = 2 Ω/m ; ρe = slope * A = 2 * 5e-7 = 1e-6 Ω·m",
  "45": "R ∝ 1/σ ; RB/RA = σA/σB = 3 ; RB = 36 Ω",
  "46": "Rt = 30 Ω ; I = 0.4 A ; V6 = 2.4 V ; V9 = 3.6 V ; V15 = 6 V",
  "47": "6//3 = 2 Ω ; Req = 6 Ω ; I = 2 A ; V(3Ω) = 4 V ; I6 = 2/3 A ; I3 = 4/3 A",
  "48": "(2//4)+(3//6) = 10/3 Ω",
  "49": "Rcu = 0.4 Ω ; Rfe = 0.072 Ω ; Rt = 0.472 Ω ; VB = 3.2*0.472 = 1.51 V",
  "50": "2R1/R2 = 6/3 → R1/R2 = 1",
  "51": "P ∝ 1/ρe فالقدرة الأكبر للموصل x ; Nx:Ny:Nz = 15:20:24",
  "52": "Rx = VB/I ; Ry = 2Rx ; ℓy/Ay = (4/3)(ℓ/A)",
  "53": "أربع مقاومات متساوية على التوازي ; Rab = 8/4 = 2 Ω",
  "54": "Rxy = [(4//6//12)+16]//6 = 4.5 Ω",
  "55": "I1 = VB/3R ; I2 = VB/2R ; I1/I2 = 2/3",
  "56": "Rs = (12//18//36)+6 = 12 Ω ; I = 2 A ; Vab = 12 V",
  "57": "R = 6 Ω ; R'ab مع الغلق = 4.4 Ω",
  "58": "RA = RB = 100 Ω ; RC = RD = 100 Ω ; Rt = 250 Ω ; It = 1 A",
  "59": "1/A = 4e6 m⁻² ; R = 12 Ω من الرسم ; σ = 4e6 Ω⁻¹m⁻¹",
  "60": "R = 30 Ω عند L = 12 m ; ρe = 2.5e-5 Ω·m ; σ = 4e4 Ω⁻¹m⁻¹",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const apiKey = Deno.env.get("AI_API_KEY");
  if (!apiKey) return json({ error: "server_not_configured" }, 500);
  const model = Deno.env.get("AI_MODEL") ?? "gpt-4o-mini";
  const baseUrl = Deno.env.get("AI_BASE_URL") ?? "https://api.openai.com/v1";

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "bad_form_data" }, 400);
  }

  const image = form.get("image");
  const questionId = String(form.get("question_id") ?? "").trim();
  if (!(image instanceof File)) return json({ error: "missing_image" }, 400);
  if (!image.type.startsWith("image/")) return json({ error: "not_an_image" }, 400);
  if (image.size > 8 * 1024 * 1024) return json({ error: "image_too_large" }, 413);
  if (!questionId) return json({ error: "missing_question_id" }, 400);

  const buf = new Uint8Array(await image.arrayBuffer());
  let b64 = "";
  const chunk = 0x8000;
  for (let i = 0; i < buf.length; i += chunk) {
    b64 += String.fromCharCode(...buf.subarray(i, i + chunk));
  }
  b64 = btoa(b64);

  const reference = MODEL_ANSWERS[questionId] ?? "(لا يوجد حل مرجعي محفوظ لهذا السؤال)";

  const prompt = [
    "أنت مصحح فيزياء للثانوية العامة المصرية.",
    "المطلوب: تقدير تقريبي لإجابة الطالب المكتوبة بخط اليد في الصورة، وليس تصحيحًا نهائيًا.",
    `رقم السؤال: ${questionId}`,
    `الحل النموذجي المختصر: ${reference}`,
    "قواعد:",
    "1) اقرأ الخطوات الظاهرة فقط، ولا تخترع خطوات غير مكتوبة.",
    "2) راجع صحة القانون، والتعويض، والوحدات، والنتيجة النهائية.",
    "3) إن كانت الصورة غير واضحة أو لا تحتوي حلًا، اجعل confidence = low واذكر ذلك في feedback.",
    "4) اكتب feedback بالعربية المصرية المبسطة، في 3 أسطر كحد أقصى، مع ذكر أهم خطأ إن وجد.",
    "أعد JSON فقط بالشكل: {\"grade\": رقم من 0 إلى 10, \"feedback\": \"نص\", \"confidence\": \"low|medium|high\"}",
  ].join("\n");

  const resp = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image_url", image_url: { url: `data:${image.type};base64,${b64}` } },
          ],
        },
      ],
    }),
  });

  if (!resp.ok) {
    const detail = await resp.text();
    console.error("provider_error", resp.status, detail.slice(0, 500));
    return json({ error: "grading_failed" }, 502);
  }

  const data = await resp.json();
  const raw = data?.choices?.[0]?.message?.content ?? "{}";
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(raw);
  } catch {
    return json({ grade: null, feedback: "تعذر قراءة نتيجة التصحيح.", confidence: "low" });
  }

  const grade = Number(parsed.grade);
  return json({
    grade: Number.isFinite(grade) ? Math.max(0, Math.min(10, grade)) : null,
    feedback: typeof parsed.feedback === "string" ? parsed.feedback : "",
    confidence: parsed.confidence ?? "low",
  });
});
