#!/usr/bin/env node
/**
 * Automated Daily Social Distribution Script (3x Daily via GitHub Actions)
 *
 * Uses official APIs only (ban-free & compliant):
 *  - Facebook Page Graph API (requires FB_PAGE_ID + FB_PAGE_ACCESS_TOKEN)
 *  - Telegram Channel Bot API (requires TELEGRAM_BOT_TOKEN + TELEGRAM_CHANNEL_ID)
 *  - Optional Automation Webhook for Make.com / IFTTT / Buffer / Zapier (SOCIAL_WEBHOOK_URL)
 *
 * Picks the latest daily blog post or top active job circular from Firestore
 * and posts an engaging Bengali update with a direct link back to the portal.
 */

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const SITE_URL = (process.env.SITE_URL || "https://bd-chakri-portal.vercel.app").replace(/\/$/, "");
const FB_PAGE_ID = (process.env.FB_PAGE_ID || "").trim();
const FB_PAGE_ACCESS_TOKEN = (process.env.FB_PAGE_ACCESS_TOKEN || "").trim();
const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
const TELEGRAM_CHANNEL_ID = (process.env.TELEGRAM_CHANNEL_ID || "").trim();
const SOCIAL_WEBHOOK_URL = (process.env.SOCIAL_WEBHOOK_URL || "").trim();

function initDb() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("Missing FIREBASE_SERVICE_ACCOUNT secret");
  const serviceAccount = JSON.parse(raw);
  initializeApp({ credential: cert(serviceAccount) });
  return getFirestore();
}

function getSlotIndex() {
  const hourUtc = new Date().getUTCHours();
  if (hourUtc < 6) return 0; // Morning (9:15 AM BST)
  if (hourUtc < 12) return 1; // Afternoon (2:15 PM BST)
  return 2; // Evening (8:15 PM BST)
}

async function pickPostPayload(db) {
  const slot = getSlotIndex();
  const [blogsSnap, jobsSnap] = await Promise.all([
    db.collection("meta").doc("blogs_index").get(),
    db.collection("meta").doc("jobs_index").get(),
  ]);

  const blogs = blogsSnap.exists ? blogsSnap.data()?.items || [] : [];
  const jobs = jobsSnap.exists ? jobsSnap.data()?.items || [] : [];

  // Slot 0 & 2: share the freshest daily blog post; Slot 1: share a top active circular
  if (slot !== 1 && blogs.length > 0) {
    const blog = blogs[0];
    const url = `${SITE_URL}/blog/${blog.slug}`;
    const message = [
      `📢 ${blog.title}`,
      "",
      blog.excerpt || "আজকের গুরুত্বপূর্ণ সরকারি ও বেসরকারি চাকরির নিয়োগ বিজ্ঞপ্তি ও প্রস্তুতি গাইড।",
      "",
      `🔗 বিস্তারিত পড়ুন ও আবেদন করুন: ${url}`,
      "",
      "#সরকারি_চাকরি #GovtJobCircular2026 #BDJobs #চাকরির_খবর #বাংলাদেশ",
    ].join("\n");
    return { kind: "blog", title: blog.title, url, message };
  }

  const hotJobs = jobs.filter((j) => !j.is_expired);
  const picked = hotJobs[slot % Math.max(1, hotJobs.length)] || jobs[0];
  if (!picked) {
    return {
      kind: "home",
      title: "আজকের সকল সরকারি ও বেসরকারি চাকরির খবর",
      url: SITE_URL,
      message: `📢 আজকের সকল চলমান সরকারি ও বেসরকারি চাকরির বিজ্ঞপ্তি একসাথে দেখুন:\n🔗 ${SITE_URL}\n\n#সরকারি_চাকরি #BDJobs`,
    };
  }

  const url = `${SITE_URL}/jobs/${picked.slug}`;
  const message = [
    `🔥 নতুন নিয়োগ বিজ্ঞপ্তি: ${picked.title}`,
    picked.vacancies ? `👥 পদসংখ্যা: ${picked.vacancies}` : null,
    picked.deadline_text ? `⏰ আবেদনের শেষ তারিখ: ${picked.deadline_text}` : null,
    "",
    `✅ অনলাইনে আবেদন, যোগ্যতা ও সার্কুলার PDF দেখুন: ${url}`,
    "",
    "#নতুন_নিয়োগ #সরকারি_চাকরি #BDGovtJob #চাকরির_বিজ্ঞপ্তি",
  ]
    .filter((line) => line !== null)
    .join("\n");

  return { kind: "job", title: picked.title, url, message };
}

async function postToFacebook(payload) {
  if (!FB_PAGE_ID || !FB_PAGE_ACCESS_TOKEN) {
    console.log("⏭️ Facebook Page not configured (set FB_PAGE_ID & FB_PAGE_ACCESS_TOKEN secrets to enable).");
    return;
  }
  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(FB_PAGE_ID)}/feed`;
  const body = new URLSearchParams({
    message: payload.message,
    link: payload.url,
    access_token: FB_PAGE_ACCESS_TOKEN,
  });
  const res = await fetch(endpoint, { method: "POST", body });
  const data = await res.json();
  if (!res.ok) {
    console.error("❌ Facebook Graph API error:", JSON.stringify(data));
  } else {
    console.log("✅ Published to Facebook Page:", data.id);
  }
}

async function postToTelegram(payload) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHANNEL_ID) {
    console.log("⏭️ Telegram Channel not configured (set TELEGRAM_BOT_TOKEN & TELEGRAM_CHANNEL_ID secrets to enable).");
    return;
  }
  const endpoint = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHANNEL_ID,
      text: payload.message,
      disable_web_page_preview: false,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) {
    console.error("❌ Telegram API error:", JSON.stringify(data));
  } else {
    console.log("✅ Published to Telegram Channel:", data.result?.message_id);
  }
}

async function postToWebhook(payload) {
  if (!SOCIAL_WEBHOOK_URL) {
    console.log("⏭️ Social Webhook not configured (optional SOCIAL_WEBHOOK_URL for Make/IFTTT/Buffer).");
    return;
  }
  const res = await fetch(SOCIAL_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      rss_url: `${SITE_URL}/rss.xml`,
      published_at: new Date().toISOString(),
    }),
  });
  console.log(`✅ Webhook dispatched (HTTP ${res.status})`);
}

async function main() {
  const db = initDb();
  const payload = await pickPostPayload(db);
  console.log(`📣 Prepared social post [${payload.kind}]: ${payload.title}`);
  console.log(`🔗 Link: ${payload.url}`);

  await Promise.all([
    postToFacebook(payload),
    postToTelegram(payload),
    postToWebhook(payload),
  ]);
}

main().catch((err) => {
  console.error("Fatal social distribution error:", err);
  process.exit(1);
});
