import fs from "node:fs";
import path from "node:path";
import admin from "firebase-admin";

const inputPath = process.argv[2] || path.resolve("synced.json");
const rawJson = fs.readFileSync(inputPath, "utf8");
const payload = JSON.parse(rawJson);

let credential;
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  credential = admin.credential.cert(serviceAccount);
} else {
  credential = admin.credential.applicationDefault();
}

const projectId =
  process.env.FIREBASE_PROJECT_ID ||
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
  "bd-chakri-portal-2026";

admin.initializeApp({ credential, projectId });
const db = admin.firestore();

const BATCH_SIZE = 25;
const MAX_COMMIT_ATTEMPTS = 4;
const RETRYABLE_GRPC_CODES = new Set([4, 8, 10, 13, 14]);

function isRetryableFirestoreError(error) {
  return (
    RETRYABLE_GRPC_CODES.has(error?.code) ||
    /DEADLINE_EXCEEDED|UNAVAILABLE|RESOURCE_EXHAUSTED|INTERNAL|ABORTED/i.test(
      String(error?.message || "")
    )
  );
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function commitWithRetry(batch, label) {
  for (let attempt = 1; attempt <= MAX_COMMIT_ATTEMPTS; attempt++) {
    try {
      await batch.commit();
      return;
    } catch (error) {
      const canRetry =
        attempt < MAX_COMMIT_ATTEMPTS && isRetryableFirestoreError(error);
      if (!canRetry) throw error;

      const waitMs = 1_000 * 2 ** (attempt - 1);
      console.warn(
        `${label} failed on attempt ${attempt}/${MAX_COMMIT_ATTEMPTS} (${error.code || "unknown"}); retrying in ${waitMs}ms...`
      );
      await delay(waitMs);
    }
  }
}

async function syncAll() {
  const jobs = Array.isArray(payload.jobs) ? payload.jobs : [];
  console.log(`Syncing ${jobs.length} jobs to Firestore project "${projectId}"...`);

  // 1. Write lightweight meta/jobs_index (NO content_html!) for ultra-fast ~80KB single-doc reads
  const lightweightIndex = jobs.map((j) => ({
    id: j.id,
    slug: j.slug,
    title: j.title,
    summary: j.summary,
    primary_type: j.primary_type,
    primary_type_label_bn: j.primary_type_label_bn,
    primary_type_label_en: j.primary_type_label_en,
    types: j.types || [],
    is_hot: Boolean(j.is_hot),
    is_online_apply: Boolean(j.is_online_apply),
    is_new: Boolean(j.is_new),
    vacancy_label: j.vacancy_label ?? null,
    education_levels: j.education_levels || [],
    deadline_text: j.deadline_text ?? null,
    days_left: j.days_left ?? null,
    image_url: j.image_url ?? null,
    published_at: j.published_at,
    updated_at: j.updated_at,
    source_url: j.source_url,
  }));

  await Promise.all([
    db.collection("meta").doc("dashboard").set(
      {
        live_stats: payload.live_stats || {},
        types: payload.types || [],
        total_cached: jobs.length,
        last_synced_at: payload.last_synced_at || new Date().toISOString(),
      },
      { merge: true }
    ),
    db.collection("meta").doc("jobs_index").set({
      items: lightweightIndex,
      updated_at: payload.last_synced_at || new Date().toISOString(),
    }),
  ]);

  // 2. Batch upsert full job documents (for /jobs/[slug] reader pages)
  // A single Commit RPC has a 10 MiB request limit and a finite deadline.
  // Source HTML can make a 400-document batch several megabytes, which has
  // repeatedly timed out on GitHub-hosted runners. Small batches isolate a
  // transient failure and keep each request comfortably below that limit.
  const CHUNK_SIZE = BATCH_SIZE;
  let written = 0;

  for (let i = 0; i < jobs.length; i += CHUNK_SIZE) {
    const chunk = jobs.slice(i, i + CHUNK_SIZE);
    const batch = db.batch();
    for (const job of chunk) {
      if (!job.slug) continue;
      const cleanJob = { ...job };
      if (
        typeof cleanJob.content_html === "string" &&
        Buffer.byteLength(cleanJob.content_html, "utf8") > 750_000
      ) {
        cleanJob.content_html = cleanJob.content_html.slice(0, 350_000);
      }
      const ref = db.collection("jobs").doc(String(job.slug));
      batch.set(ref, cleanJob, { merge: true });
      written++;
    }
    await commitWithRetry(
      batch,
      `Firestore jobs batch ${i / CHUNK_SIZE + 1} (${chunk.length} documents)`
    );
  }

  console.log(
    `Successfully synced ${written} jobs + meta/dashboard + lightweight meta/jobs_index to Firestore.`
  );

  // 3. Ping IndexNow
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const indexNowKey = process.env.INDEXNOW_KEY;
  if (siteUrl && indexNowKey && jobs.length > 0) {
    try {
      const host = new URL(siteUrl).host;
      const urls = [
        `${siteUrl.replace(/\/+$/, "")}/`,
        `${siteUrl.replace(/\/+$/, "")}/sitemap.xml`,
        ...jobs
          .slice(0, 20)
          .map((j) => `${siteUrl.replace(/\/+$/, "")}/jobs/${j.slug}`),
      ];
      const resp = await fetch("https://api.indexnow.org/IndexNow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host,
          key: indexNowKey,
          keyLocation: `${siteUrl.replace(/\/+$/, "")}/${indexNowKey}.txt`,
          urlList: urls,
        }),
      });
      console.log(`IndexNow ping status: ${resp.status}`);
    } catch (err) {
      console.warn("IndexNow ping skipped:", err.message);
    }
  }
}

syncAll()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Firestore sync failed:", err);
    process.exit(1);
  });
