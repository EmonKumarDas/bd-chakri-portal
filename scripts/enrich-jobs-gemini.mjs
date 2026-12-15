import admin from "firebase-admin";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.log("GEMINI_API_KEY not set — skipping AI circular enrichment.");
  process.exit(0);
}

let credential;
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  credential = admin.credential.cert(
    JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  );
} else {
  credential = admin.credential.applicationDefault();
}

const projectId =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  "bd-chakri-portal-2026";

admin.initializeApp({ credential, projectId });
const db = admin.firestore();

const MAX_PER_RUN = parseInt(process.env.ENRICH_LIMIT || "6", 10);

async function generateGuide(job) {
  const prompt = `You are a Bangladeshi government job counselor. Write a concise, unique, genuinely helpful Bengali guide for this specific circular.

Circular Title: ${job.title}
Sector: ${job.primary_type_label_bn}
Vacancy: ${job.vacancy_label || "বিজ্ঞপ্তি অনুযায়ী"}
Education: ${(job.education_levels || []).join(", ") || "বিজ্ঞপ্তি অনুযায়ী"}
Deadline: ${job.deadline_text || "চলমান"}
Online Apply: ${job.is_online_apply ? "Yes (Teletalk/Online)" : "Check circular"}
Summary excerpt: ${job.summary || ""}

Return ONLY valid JSON:
{
  "summary_bn": "2-3 sentences unique Bengali overview of this specific recruitment and who should apply",
  "apply_steps": ["Step 1 in Bengali", "Step 2 in Bengali", "Step 3 in Bengali", "Step 4 in Bengali"],
  "exam_tips": ["Specific prep tip 1 in Bengali", "Specific prep tip 2 in Bengali", "Specific prep tip 3 in Bengali"]
}`;

  const endpoint =
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent";

  const resp = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.6,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!resp.ok) return null;
  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  const parsed = JSON.parse(text);
  if (!parsed.summary_bn || !Array.isArray(parsed.apply_steps)) return null;
  return {
    summary_bn: String(parsed.summary_bn).trim(),
    apply_steps: parsed.apply_steps.slice(0, 5).map(String),
    exam_tips: Array.isArray(parsed.exam_tips)
      ? parsed.exam_tips.slice(0, 5).map(String)
      : [],
  };
}

async function main() {
  const idxSnap = await db.collection("meta").doc("jobs_index").get();
  const items = idxSnap.exists ? idxSnap.data()?.items || [] : [];
  let enriched = 0;

  for (const job of items) {
    if (enriched >= MAX_PER_RUN) break;
    const ref = db.collection("jobs").doc(String(job.slug));
    const snap = await ref.get();
    if (!snap.exists) continue;
    const data = snap.data();
    if (data?.ai_guide?.summary_bn) continue; // already enriched

    try {
      const guide = await generateGuide(job);
      if (guide) {
        await ref.set({ ai_guide: guide }, { merge: true });
        enriched++;
        console.log(`Enriched [${enriched}/${MAX_PER_RUN}]: ${job.slug}`);
      }
    } catch (err) {
      console.warn(`Skipped ${job.slug}:`, err.message);
    }
  }

  console.log(`AI circular enrichment done (${enriched} newly enriched).`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Enrichment error:", err);
    process.exit(0); // never break sync pipeline
  });
