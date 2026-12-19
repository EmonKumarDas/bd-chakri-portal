#!/usr/bin/env node
/**
 * High-Retention Bangla Job Shorts Generator (1080x1920 9:16 MP4)
 *
 * Designed specifically for YouTube Shorts Feed retention (>85% AVD & high engagement):
 *   1. Picks the latest unposted active job circular from Firestore (or live RSS fallback)
 *   2. Uses Gemini AI to craft a tight 22-27s high-hook script (55-68 words, NO slow greeting!)
 *      + high-CTR Bengali title + pinned comment prompt
 *   3. Generates realistic Bangladeshi Bengali voiceover via Gemini 2.5 Flash Native Audio TTS
 *   4. Renders 6 fast-paced, category-themed 1080x1920 studio scenes with burned-in captions
 *   5. Assembles dynamic 30fps MP4 with alternating zoom/pan, xfade transitions & subtle news pulse
 *
 * Outputs:
 *   <outDir>/short.mp4
 *   <outDir>/metadata.json
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const SITE_URL = (process.env.SITE_URL || "https://bd-chakri-portal.pages.dev").replace(/\/$/, "");
const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || "").trim();
const OUT_DIR = path.resolve(process.argv[2] || path.join(ROOT, "tmp_short"));
fs.mkdirSync(OUT_DIR, { recursive: true });

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No headless Chrome/Chromium browser found.");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pickTheme(primaryType = "") {
  const t = String(primaryType).toLowerCase();
  if (t.includes("defence") || t.includes("police")) {
    return {
      bg1: "#1e3a8a",
      bg2: "#0f172a",
      accent: "#facc15",
      pillBg: "rgba(250, 204, 21, 0.18)",
      pillBorder: "#facc15",
      pillText: "#fde047",
      tickerBg: "#1d4ed8",
    };
  }
  if (t.includes("bank")) {
    return {
      bg1: "#065f46",
      bg2: "#022c22",
      accent: "#34d399",
      pillBg: "rgba(52, 211, 153, 0.18)",
      pillBorder: "#34d399",
      pillText: "#6ee7b7",
      tickerBg: "#047857",
    };
  }
  if (t.includes("education")) {
    return {
      bg1: "#3730a3",
      bg2: "#0f172a",
      accent: "#38bdf8",
      pillBg: "rgba(56, 189, 248, 0.18)",
      pillBorder: "#38bdf8",
      pillText: "#7dd3fc",
      tickerBg: "#4338ca",
    };
  }
  if (t.includes("pharma") || t.includes("ngo")) {
    return {
      bg1: "#0f766e",
      bg2: "#0f172a",
      accent: "#2dd4bf",
      pillBg: "rgba(45, 212, 191, 0.18)",
      pillBorder: "#2dd4bf",
      pillText: "#5eead4",
      tickerBg: "#0d9488",
    };
  }
  // Default Bangladesh Govt theme (BD Green + Red + Gold)
  return {
    bg1: "#006A4E",
    bg2: "#020617",
    accent: "#facc15",
    pillBg: "rgba(250, 204, 21, 0.18)",
    pillBorder: "#facc15",
    pillText: "#fde047",
    tickerBg: "#1e73be",
  };
}

async function fetchCandidateJob() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const { initializeApp, cert, getApps } = await import("firebase-admin/app");
    const { getFirestore } = await import("firebase-admin/firestore");
    if (!getApps().length) {
      initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
    }
    const db = getFirestore();
    const [jobsSnap, postedSnap] = await Promise.all([
      db.collection("meta").doc("jobs_index").get(),
      db.collection("meta").doc("youtube_posted").get(),
    ]);
    const jobs = jobsSnap.exists ? jobsSnap.data()?.items || [] : [];
    const postedSlugs = new Set(postedSnap.exists ? postedSnap.data()?.slugs || [] : []);
    const active = jobs.filter((j) => !j.is_expired && j.slug && j.title);
    const fresh = active.find((j) => !postedSlugs.has(j.slug)) || active[0];
    if (fresh) {
      return { job: fresh, postedSlugs: Array.from(postedSlugs) };
    }
  }

  const res = await fetch(`${SITE_URL}/rss.xml`);
  const xml = await res.text();
  const itemMatch = xml.match(/<item>[\s\S]*?<link>([^<]*\/jobs\/[^<]+)<\/link>[\s\S]*?<\/item>/);
  const titleMatch = itemMatch?.[0].match(/<title>([^<]+)<\/title>/);
  const descMatch = itemMatch?.[0].match(/<description>([^<]+)<\/description>/);
  const catMatch = itemMatch?.[0].match(/<category>([^<]+)<\/category>/);
  const link = itemMatch?.[1] || `${SITE_URL}/`;
  const slug = link.split("/jobs/")[1] || "latest-govt-job";

  return {
    job: {
      slug,
      title: (titleMatch?.[1] || "নতুন সরকারি চাকরির নিয়োগ বিজ্ঞপ্তি ২০২৬")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"'),
      summary: (descMatch?.[1] || "নতুন সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি প্রকাশিত হয়েছে।")
        .replace(/&amp;/g, "&"),
      primary_type: "government",
      primary_type_label_bn: catMatch?.[1] || "সরকারি চাকরি",
      vacancy_label: "একাধিক পদ",
      deadline_text: "শীঘ্রই শেষ হচ্ছে",
      education_levels: ["এসএসসি / এইচএসসি / স্নাতক"],
      image_url: null,
    },
    postedSlugs: [],
  };
}

async function generateScriptWithGemini(job) {
  const applyUrl = `${SITE_URL}/jobs/${job.slug}`;
  const eduText =
    job.education_levels && job.education_levels.length
      ? job.education_levels.slice(0, 3).join(", ")
      : "এসএসসি / এইচএসসি / স্নাতক";
  const vacancyText = job.vacancy_label || "একাধিক শূন্যপদ";
  const deadlineText = job.deadline_text || "বিজ্ঞপ্তি অনুযায়ী";

  const fallback = {
    hook_badge: "🚨 বড় নিয়োগ বিজ্ঞপ্তি ২০২৬",
    hook_headline: job.title.slice(0, 56),
    hook_sub: `${vacancyText} · শেষ তারিখ: ${deadlineText}`,
    org_badge: job.primary_type_label_bn || "সরকারি চাকরি",
    vacancy_text: vacancyText,
    education_text: eduText,
    deadline_text: deadlineText,
    captions: [
      `🔥 ${job.title.slice(0, 48)}`,
      `👥 পদসংখ্যা: ${vacancyText}`,
      `🎓 যোগ্যতা: ${eduText}`,
      `⏰ শেষ সময়: ${deadlineText}`,
      `✅ ১ ক্লিকে আবেদন লিংক কমেন্টে!`,
      `💬 আপনার যোগ্যতা কমেন্টে লিখুন!`,
    ],
    speech_script: `ব্রেকিং চাকরির খবর! ${job.title} প্রকাশিত হয়েছে। এখানে ${vacancyText} জনবল নেওয়া হবে, আর যোগ্যতা লাগবে ${eduText}। আবেদনের শেষ তারিখ ${deadlineText}, তাই একদম দেরি করবেন না! সরাসরি আবেদন লিংক ও ৩০০ বাই ৩০০ ছবি বানানোর ফ্রি টুলস প্রথম কমেন্টে দেওয়া আছে। আপনার শিক্ষাগত যোগ্যতা কী? কমেন্টে জানান, আর প্রতিদিন নতুন চাকরির খবর পেতে সাবস্ক্রাইব করুন!`,
    yt_title: `${job.title.slice(0, 74)} | দ্রুত আবেদন করুন #Shorts`,
    pinned_comment: `✅ সরাসরি অনলাইন আবেদন ও বিস্তারিত সার্কুলার:\n👉 ${applyUrl}\n\n📏 ফ্রি ৩০০×৩০০ ছবি রিসাইজার: ${SITE_URL}/photo-resizer\n🧮 ফ্রি বয়স ক্যালকুলেটর: ${SITE_URL}/age-calculator\n\n💬 আপনি কোন জেলা থেকে ও কোন পদে আবেদন করছেন? কমেন্টে লিখুন!`,
    yt_description: [
      `🔥 ${job.title}`,
      "",
      `✅ সরাসরি আবেদন ও বিস্তারিত সার্কুলার দেখুন: ${applyUrl}`,
      `📏 ফ্রি ৩০০×৩০০ ছবি রিসাইজার: ${SITE_URL}/photo-resizer`,
      `🧮 ফ্রি বয়স ক্যালকুলেটর: ${SITE_URL}/age-calculator`,
      "",
      `📌 ক্যাটাগরি: ${job.primary_type_label_bn || "সরকারি চাকরি"}`,
      `👥 পদসংখ্যা: ${vacancyText}`,
      `⏰ আবেদনের শেষ তারিখ: ${deadlineText}`,
      "",
      "🔔 প্রতিদিন সরকারি, ব্যাংক, পুলিশ ও ডিফেন্স চাকরির সবার আগে আপডেট পেতে সাবস্ক্রাইব করুন!",
      "",
      "#Shorts #সরকারি_চাকরি #BDGovtJob2026 #চাকরির_খবর #BDChakriPortal #GovtJobCircular",
    ].join("\n"),
    yt_tags: [
      "সরকারি চাকরি ২০২৬",
      "চাকরির খবর",
      "bd govt job circular 2026",
      "new job circular bangladesh",
      "govt job shorts",
      "bd chakri portal",
      "bank job circular 2026",
      "today job circular",
      "নিয়োগ বিজ্ঞপ্তি ২০২৬",
      "অনলাইন আবেদন",
      "টেলিটক চাকরি",
      "shorts",
    ],
  };

  if (!GEMINI_API_KEY) return fallback;

  const prompt = `You are a viral Bangladeshi YouTube Shorts creator for "বিডি সরকারি চাকরি".
Your goal is >90% retention so viewers do NOT swipe away in the first 2 seconds.
Job Title: ${job.title}
Category: ${job.primary_type_label_bn || "সরকারি চাকরি"}
Vacancies: ${vacancyText}
Education: ${eduText}
Deadline: ${deadlineText}
Summary: ${job.summary || ""}

STRICT RULES:
- NO slow "আসসালামু আলাইকুম" greeting! Start IMMEDIATELY with an explosive hook in the first 5 words (e.g., "ব্রেকিং! ${vacancyText} পদে নতুন সরকারি নিয়োগ!" or "এই সুযোগ হাতছাড়া করবেন না!").
- Keep "speech_script" tight: 55 to 68 words total (22-27 seconds spoken) in crisp, energetic Dhaka Bengali. NO emojis, NO URLs, NO bullet symbols.
- End with an engaging comment question + subscribe CTA.
- Return STRICT JSON ONLY (no markdown fences):
{
  "hook_badge": "Short 2-4 word Bengali urgency badge with 1 emoji",
  "hook_headline": "Punchy Bengali headline (max 48 chars) that triggers curiosity",
  "hook_sub": "Short sub-line (max 44 chars) with vacancy or education highlight",
  "speech_script": "55-68 word energetic Bengali Shorts script",
  "captions": [
    "6 short Bengali on-screen caption lines (max 42 chars each), matching the 6 scenes in order"
  ],
  "yt_title": "High-CTR Bengali YouTube Shorts title (max 82 chars) ending with #Shorts",
  "yt_tags": ["12 to 15 high-search Bengali and English tags"]
}`;

  for (const model of ["gemini-flash-latest", "gemini-2.5-flash", "gemini-2.5-flash-lite"]) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": GEMINI_API_KEY,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.75,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const parsed = JSON.parse(rawText.replace(/^```json\s*|\s*```$/g, "").trim());
      if (parsed.speech_script && parsed.hook_headline) {
        return {
          ...fallback,
          hook_badge: String(parsed.hook_badge || fallback.hook_badge).slice(0, 34),
          hook_headline: String(parsed.hook_headline).slice(0, 62),
          hook_sub: String(parsed.hook_sub || fallback.hook_sub).slice(0, 56),
          speech_script: String(parsed.speech_script).replace(/[*#_`]/g, "").trim(),
          captions:
            Array.isArray(parsed.captions) && parsed.captions.length >= 6
              ? parsed.captions.slice(0, 6).map((c) => String(c).slice(0, 52))
              : fallback.captions,
          yt_title: String(parsed.yt_title || fallback.yt_title).slice(0, 96),
          yt_tags:
            Array.isArray(parsed.yt_tags) && parsed.yt_tags.length >= 5
              ? parsed.yt_tags.slice(0, 18).map(String)
              : fallback.yt_tags,
        };
      }
    } catch {
      // try next model
    }
  }
  return fallback;
}

async function fetchLogoDataUri(imageUrl) {
  const localSeal = path.join(ROOT, "frontend", "public", "icon-512.png");
  const sealUri = `data:image/png;base64,${fs.readFileSync(localSeal).toString("base64")}`;
  if (!imageUrl) return sealUri;
  try {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return sealUri;
    const ct = res.headers.get("content-type") || "image/png";
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 400) return sealUri;
    return `data:${ct};base64,${buf.toString("base64")}`;
  } catch {
    return sealUri;
  }
}

function buildSlideHtml({
  slideNum,
  totalSlides,
  theme,
  badge,
  headline,
  bodyHtml,
  captionText,
  footerNote,
  logoUri,
  sealUri,
}) {
  const pct = Math.round((slideNum / totalSlides) * 100);
  return `<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@500;600;700&display=swap" rel="stylesheet">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:1080px; height:1920px; overflow:hidden; position:relative;
  font-family: 'Hind Siliguri', sans-serif; color:#ffffff;
  background: radial-gradient(circle at 22% 14%, ${theme.bg1} 0%, #0f172a 58%, ${theme.bg2} 100%);
  display:flex; flex-direction:column; justify-content:space-between; padding:74px 62px 115px;
}
.grid-bg {
  position:absolute; inset:0; opacity:0.08;
  background-image: linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px);
  background-size: 64px 64px;
}
.orb1 { position:absolute; width:780px; height:780px; border-radius:50%; top:-200px; right:-210px;
  background:radial-gradient(circle, ${theme.accent}38, transparent 68%); }
.orb2 { position:absolute; width:820px; height:820px; border-radius:50%; bottom:-240px; left:-220px;
  background:radial-gradient(circle, rgba(56,189,248,0.24), transparent 68%); }
.topbar { display:flex; align-items:center; justify-content:space-between; z-index:2; }
.brand { display:flex; align-items:center; gap:18px; background:rgba(15,23,42,0.78);
  border:2px solid rgba(255,255,255,0.22); border-radius:999px; padding:12px 26px 12px 14px; }
.brand img { width:58px; height:58px; border-radius:50%; background:#fff; padding:4px; }
.brand span { font-size:30px; font-weight:700; color:#f8fafc; }
.live { background:#dc2626; color:#fff; font-size:28px; font-weight:700; padding:12px 28px;
  border-radius:999px; box-shadow:0 8px 30px rgba(220,38,38,0.6); }
.center { z-index:2; display:flex; flex-direction:column; align-items:center; text-align:center; gap:32px; }
.org-ring { width:220px; height:220px; border-radius:50%; background:#ffffff; padding:20px;
  border:11px solid ${theme.accent}; box-shadow:0 24px 70px rgba(0,0,0,0.55);
  display:flex; align-items:center; justify-content:center; }
.org-ring img { width:100%; height:100%; object-fit:contain; }
.cat-pill { display:inline-block; background:${theme.pillBg}; color:${theme.pillText};
  border:2.5px solid ${theme.pillBorder}; font-size:34px; font-weight:700; padding:10px 34px; border-radius:999px; }
h1 { font-size:74px; line-height:1.16; font-weight:700; color:#ffffff;
  text-shadow:0 6px 24px rgba(0,0,0,0.5); max-width:950px; }
.card { width:100%; background:rgba(15,23,42,0.82); border:3px solid rgba(255,255,255,0.2);
  border-radius:34px; padding:40px 44px; box-shadow:0 24px 65px rgba(0,0,0,0.48); text-align:left; }
.row { display:flex; align-items:center; justify-content:space-between; padding:20px 0;
  border-bottom:2px solid rgba(255,255,255,0.12); font-size:38px; }
.row:last-child { border-bottom:none; }
.label { color:#cbd5e1; font-weight:600; }
.val { color:${theme.accent}; font-weight:700; text-align:right; max-width:60%; }
.step { display:flex; align-items:center; gap:22px; padding:18px 0; font-size:36px; font-weight:600;
  border-bottom:2px solid rgba(255,255,255,0.1); }
.step:last-child { border-bottom:none; }
.num { width:56px; height:56px; border-radius:50%; background:${theme.accent}; color:#0f172a;
  display:flex; align-items:center; justify-content:center; font-size:32px; font-weight:700; flex-shrink:0; }
.big-cta { text-align:center; }
.big-cta .sub-btn { display:inline-block; margin-top:22px; background:#dc2626; color:#fff;
  font-size:44px; font-weight:700; padding:20px 54px; border-radius:24px;
  box-shadow:0 16px 40px rgba(220,38,38,0.6); border:4px solid #fca5a5; }
.caption-box { z-index:2; background:rgba(2,6,23,0.88); border:3px solid ${theme.accent};
  border-radius:24px; padding:22px 32px; text-align:center; font-size:42px; font-weight:700;
  color:#fef08a; box-shadow:0 12px 35px rgba(0,0,0,0.55); }
.footer { z-index:2; display:flex; flex-direction:column; gap:18px; }
.ticker { background:${theme.tickerBg}; border:2px solid rgba(255,255,255,0.32); border-radius:20px;
  padding:18px 28px; text-align:center; font-size:32px; font-weight:700; color:#ffffff; }
.progress-wrap { width:100%; height:14px; background:rgba(255,255,255,0.18); border-radius:999px; overflow:hidden; }
.progress-fill { width:${pct}%; height:100%; background:linear-gradient(90deg, ${theme.accent}, #38bdf8); border-radius:999px; }
</style></head><body>
<div class="grid-bg"></div><div class="orb1"></div><div class="orb2"></div>
<div class="topbar">
  <div class="brand"><img src="${sealUri}" /><span>বিডি সরকারি চাকরি</span></div>
  <div class="live">● লাইভ ${slideNum}/${totalSlides}</div>
</div>
<div class="center">
  <div class="org-ring"><img src="${logoUri}" /></div>
  <div class="cat-pill">${escapeHtml(badge)}</div>
  <h1>${escapeHtml(headline)}</h1>
  <div class="card">${bodyHtml}</div>
</div>
<div class="caption-box">${escapeHtml(captionText)}</div>
<div class="footer">
  <div class="ticker">${escapeHtml(footerNote)}</div>
  <div class="progress-wrap"><div class="progress-fill"></div></div>
</div>
</body></html>`;
}

function getAudioDurationSec(mp3Path) {
  const out = execFileSync("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    mp3Path,
  ])
    .toString()
    .trim();
  const sec = parseFloat(out);
  return Number.isFinite(sec) && sec > 3 ? sec : 24;
}

async function main() {
  const chrome = findChrome();
  const { job } = await fetchCandidateJob();
  console.log(`🎬 Generating High-Retention Short for: ${job.title}`);

  const scriptData = await generateScriptWithGemini(job);
  const logoUri = await fetchLogoDataUri(job.image_url);
  const sealUri = `data:image/png;base64,${fs
    .readFileSync(path.join(ROOT, "frontend", "public", "icon-512.png"))
    .toString("base64")}`;
  const theme = pickTheme(job.primary_type || job.primary_type_label_bn);

  // 1. Humanized Bangladeshi Bengali Voiceover
  const scriptTxt = path.join(OUT_DIR, "speech.txt");
  const voiceMp3 = path.join(OUT_DIR, "voice.mp3");
  fs.writeFileSync(scriptTxt, scriptData.speech_script, "utf8");
  const voices = ["Kore", "Puck", "Aoede", "Charon"];
  const pickedVoice = voices[new Date().getHours() % voices.length];
  execFileSync(
    "python",
    [path.join(ROOT, "scripts", "youtube", "tts_human.py"), scriptTxt, voiceMp3, pickedVoice],
    { stdio: "inherit" }
  );

  const duration = getAudioDurationSec(voiceMp3);
  console.log(`🎙️ Voiceover ready (${pickedVoice}, ${duration.toFixed(1)}s)`);

  // 2. Render 6 fast-paced 1080x1920 studio scenes
  const slidesSpec = [
    {
      badge: scriptData.hook_badge,
      headline: scriptData.hook_headline,
      bodyHtml: `<div class="row"><span class="label">পদসংখ্যা</span><span class="val">${escapeHtml(scriptData.vacancy_text)}</span></div>
                 <div class="row"><span class="label">মূল তথ্য</span><span class="val">${escapeHtml(scriptData.hook_sub)}</span></div>`,
      captionText: scriptData.captions[0],
      footerNote: "🔗 সরাসরি আবেদন লিংক প্রথম কমেন্টে",
    },
    {
      badge: `📌 ${scriptData.org_badge}`,
      headline: "কতজন লোক নেওয়া হবে?",
      bodyHtml: `<div class="row"><span class="label">মোট শূন্যপদ</span><span class="val">${escapeHtml(scriptData.vacancy_text)}</span></div>
                 <div class="row"><span class="label">চাকরির ধরন</span><span class="val">${escapeHtml(scriptData.org_badge)}</span></div>`,
      captionText: scriptData.captions[1],
      footerNote: `🌐 ভিজিট করুন: ${SITE_HOST}`,
    },
    {
      badge: "🎓 যোগ্যতা ও বয়সসীমা",
      headline: "কারা আবেদন করতে পারবেন?",
      bodyHtml: `<div class="row"><span class="label">শিক্ষাগত যোগ্যতা</span><span class="val">${escapeHtml(scriptData.education_text)}</span></div>
                 <div class="row"><span class="label">বয়সসীমা</span><span class="val">১৮–৩২ বছর (সাধারণ)</span></div>`,
      captionText: scriptData.captions[2],
      footerNote: "🧮 ফ্রি বয়স ক্যালকুলেটর রয়েছে আমাদের সাইটে",
    },
    {
      badge: "⏰ আবেদনের শেষ সময়",
      headline: "শেষ তারিখের আগেই আবেদন করুন!",
      bodyHtml: `<div class="row"><span class="label">শেষ তারিখ</span><span class="val">${escapeHtml(scriptData.deadline_text)}</span></div>
                 <div class="row"><span class="label">ছবি ও স্বাক্ষর</span><span class="val">ফ্রি ৩০০×৩০০ রিসাইজার</span></div>`,
      captionText: scriptData.captions[3],
      footerNote: `📏 ৩০০×৩০০ ছবি বানাতে ভিজিট করুন: ${SITE_HOST}`,
    },
    {
      badge: "✅ আবেদন করার ৩ সহজ ধাপ",
      headline: "মোবাইল থেকেই আবেদন করুন",
      bodyHtml: `<div class="step"><span class="num">১</span><span>প্রথম কমেন্টের লিংকে ক্লিক করুন</span></div>
                 <div class="step"><span class="num">২</span><span>সাইট থেকে ৩০০×৩০০ ছবি রেডি করুন</span></div>
                 <div class="step"><span class="num">৩</span><span>সঠিক তথ্য দিয়ে ফর্ম জমা দিন</span></div>`,
      captionText: scriptData.captions[4],
      footerNote: "👇 এখনই প্রথম কমেন্ট চেক করুন",
    },
    {
      badge: "💬 আপনার মতামত জানান",
      headline: "প্রতিদিন সরকারি চাকরির খবর পেতে...",
      bodyHtml: `<div class="big-cta">
                   <div style="font-size:38px;color:#e2e8f0;line-height:1.4;">আপনার শিক্ষাগত যোগ্যতা কী? কমেন্টে লিখুন!</div>
                   <div class="sub-btn">▶ SUBSCRIBE &amp; 🔔 BELL</div>
                 </div>`,
      captionText: scriptData.captions[5],
      footerNote: "❤️ লাইক, কমেন্ট ও শেয়ার করে অন্যদের জানিয়ে দিন",
    },
  ];

  const slidePaths = [];
  for (let i = 0; i < slidesSpec.length; i++) {
    const htmlPath = path.join(OUT_DIR, `slide_${i + 1}.html`);
    const pngPath = path.join(OUT_DIR, `slide_${i + 1}.png`);
    const html = buildSlideHtml({
      slideNum: i + 1,
      totalSlides: slidesSpec.length,
      theme,
      logoUri,
      sealUri,
      ...slidesSpec[i],
    });
    fs.writeFileSync(htmlPath, html, "utf8");
    execFileSync(chrome, [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      "--virtual-time-budget=3500",
      "--window-size=1080,1920",
      `--screenshot=${pngPath}`,
      `file:///${htmlPath.replace(/\\/g, "/")}`,
    ]);
    slidePaths.push(pngPath);
  }
  console.log(`🖼️ Rendered ${slidePaths.length} studio scenes (1080x1920)`);

  // 3. Assemble fast-paced 30fps MP4 with alternating zoom/pan, transitions & news pulse beat
  const outMp4 = path.join(OUT_DIR, "short.mp4");
  const totalSec = duration + 0.6;
  const n = slidePaths.length;
  const fade = 0.3;
  const segDur = totalSec / n;

  const motions = [
    (frames) => `scale=1180:2098,zoompan=z='min(zoom+0.0012,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=30`,
    (frames) => `scale=1180:2098,zoompan=z='if(lte(zoom,1.0),1.08,max(1.0,zoom-0.0010))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=30`,
    (frames) => `scale=1180:2098,zoompan=z='1.06':x='min(iw-iw/zoom,on*0.6)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=30`,
    (frames) => `scale=1180:2098,zoompan=z='min(zoom+0.0012,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=30`,
    (frames) => `scale=1180:2098,zoompan=z='1.06':x='max(0,(iw-iw/zoom)-on*0.6)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=30`,
    (frames) => `scale=1180:2098,zoompan=z='min(zoom+0.0014,1.09)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=30`,
  ];

  const transitions = ["wipeleft", "slideup", "fade", "slideright", "smoothleft"];
  const framesPerClip = Math.ceil((segDur + fade) * 30);

  const filterParts = [];
  for (let i = 0; i < n; i++) {
    filterParts.push(`[${i}:v]${motions[i](framesPerClip)},format=yuv420p[v${i}]`);
  }

  let prevLabel = "v0";
  for (let i = 1; i < n; i++) {
    const outLabel = i === n - 1 ? "vout" : `x${i}`;
    const offset = (segDur * i).toFixed(2);
    const trans = transitions[(i - 1) % transitions.length];
    filterParts.push(`[${prevLabel}][v${i}]xfade=transition=${trans}:duration=${fade}:offset=${offset}[${outLabel}]`);
    prevLabel = outLabel;
  }

  // Crisp voice + subtle upbeat copyright-free news pulse beat underneath
  filterParts.push(`[${n}:a]volume=1.18[va]`);
  filterParts.push(
    `aevalsrc=(0.012*sin(2*PI*220*t)+0.008*sin(2*PI*330*t))*(0.65+0.35*sin(2*PI*2.2*t)):s=44100:d=${totalSec.toFixed(2)},lowpass=f=480,afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(0, totalSec - 1.0).toFixed(2)}:d=1.0[bg]`
  );
  filterParts.push(`[va][bg]amix=inputs=2:duration=first:dropout_transition=2[aout]`);

  const ffmpegArgs = ["-y"];
  for (const p of slidePaths) {
    ffmpegArgs.push("-i", p);
  }
  ffmpegArgs.push(
    "-i", voiceMp3,
    "-filter_complex", filterParts.join(";"),
    "-map", "[vout]",
    "-map", "[aout]",
    "-t", totalSec.toFixed(2),
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "21",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "192k",
    "-movflags", "+faststart",
    outMp4
  );

  execFileSync("ffmpeg", ffmpegArgs, { stdio: "inherit" });

  const meta = {
    slug: job.slug,
    job_title: job.title,
    apply_url: `${SITE_URL}/jobs/${job.slug}`,
    voice: pickedVoice,
    duration_sec: Number(totalSec.toFixed(1)),
    yt_title: scriptData.yt_title,
    yt_description: scriptData.yt_description,
    pinned_comment: scriptData.pinned_comment,
    yt_tags: scriptData.yt_tags,
    video_path: outMp4,
    generated_at: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(OUT_DIR, "metadata.json"), JSON.stringify(meta, null, 2), "utf8");
  console.log(`✅ Short ready: ${outMp4} (${(fs.statSync(outMp4).size / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error("Fatal Short generation error:", err);
  process.exit(1);
});
