#!/usr/bin/env node
/**
 * Broadcast-Quality Bangla Job Shorts Generator (1080x1920 9:16 MP4)
 *
 * Pipeline:
 *   1. Picks the latest unposted active job circular from Firestore (or live RSS fallback)
 *   2. Uses Gemini AI to craft a natural, engaging Bangladeshi Bengali news anchor script + SEO metadata
 *   3. Generates realistic Bangladeshi Bengali Neural TTS voiceover (bn-BD-NabanitaNeural / PradeepNeural)
 *   4. Renders 4 studio-grade 1080x1920 slides via headless Chrome (100% crisp Hind Siliguri Bengali!)
 *   5. Assembles smooth animated 30fps H.264/AAC MP4 with FFmpeg + subtle ambient background pulse
 *
 * Outputs:
 *   <outDir>/short.mp4
 *   <outDir>/metadata.json
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const SITE_URL = (process.env.SITE_URL || "https://bd-chakri-portal.vercel.app").replace(/\/$/, "");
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

async function fetchCandidateJob() {
  // 1. Prefer Firestore if service account is present (enables posted-slug deduplication)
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

  // 2. Fallback: fetch from live site RSS feed (great for local dry-run tests!)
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
  const fallback = {
    hook_headline: job.title.slice(0, 68),
    org_badge: job.primary_type_label_bn || "সরকারি চাকরি",
    vacancy_text: job.vacancy_label || "একাধিক শূন্যপদ",
    education_text: (job.education_levels && job.education_levels.length
      ? job.education_levels.slice(0, 3).join(", ")
      : "এসএসসি / এইচএসসি / স্নাতক পাস"),
    deadline_text: job.deadline_text || "বিজ্ঞপ্তি অনুযায়ী",
    speech_script: `আসসালামু আলাইকুম! নতুন একটি দারুণ চাকরির খবর নিয়ে চলে এলাম। ${job.title} প্রকাশিত হয়েছে। এতে ${job.vacancy_label || "একাধিক পদে"} জনবল নিয়োগ দেওয়া হবে। শিক্ষাগত যোগ্যতা ${job.education_levels?.slice(0, 2).join(" বা ") || "স্নাতক বা সমমান"}। আবেদনের শেষ তারিখ ${job.deadline_text || "খুবই কাছাকাছি"}, তাই দেরি না করে আজই আবেদন করুন। সম্পূর্ণ সার্কুলার, বয়স ক্যালকুলেটর এবং আবেদনের সরাসরি লিংক ভিডিওর ডেসক্রিপশনে দেওয়া আছে। প্রতিদিন সরকারি চাকরির সঠিক খবর সবার আগে পেতে এখনই আমাদের চ্যানেলটি সাবস্ক্রাইব করুন এবং বেল আইকনটি বাজিয়ে দিন!`,
    yt_title: `${job.title.slice(0, 78)} #Shorts #চাকরির_খবর`,
    yt_description: [
      `🔥 ${job.title}`,
      "",
      `✅ সরাসরি আবেদন ও বিস্তারিত সার্কুলার দেখুন: ${applyUrl}`,
      `📏 ফ্রি ৩০০×৩০০ ছবি রিসাইজার: ${SITE_URL}/photo-resizer`,
      `🧮 ফ্রি বয়স ক্যালকুলেটর: ${SITE_URL}/age-calculator`,
      "",
      `📌 ক্যাটাগরি: ${job.primary_type_label_bn || "সরকারি চাকরি"}`,
      job.vacancy_label ? `👥 পদসংখ্যা: ${job.vacancy_label}` : null,
      job.deadline_text ? `⏰ আবেদনের শেষ তারিখ: ${job.deadline_text}` : null,
      "",
      "🔔 প্রতিদিন সরকারি, ব্যাংক, পুলিশ ও ডিফেন্স চাকরির সবার আগে আপডেট পেতে সাবস্ক্রাইব করুন!",
      "",
      "#Shorts #সরকারি_চাকরি #BDGovtJob2026 #চাকরির_খবর #BDChakriPortal #GovtJobCircular",
    ]
      .filter((l) => l !== null)
      .join("\n"),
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

  const prompt = `You are a top Bangladeshi YouTube Shorts news anchor for "বিডি সরকারি চাকরি" (BD Chakri Portal).
Create a crisp, high-retention, natural Bangladeshi Bengali YouTube Shorts script and metadata for this job circular.
Job Title: ${job.title}
Category: ${job.primary_type_label_bn || "সরকারি চাকরি"}
Vacancies: ${job.vacancy_label || "একাধিক পদ"}
Education: ${(job.education_levels || []).join(", ") || "বিজ্ঞপ্তি অনুযায়ী"}
Deadline: ${job.deadline_text || "চলমান"}
Summary: ${job.summary || ""}
Apply URL: ${applyUrl}

Return STRICT JSON ONLY (no markdown fences) with these exact keys:
{
  "hook_headline": "Short punchy Bengali headline (max 55 chars)",
  "speech_script": "70 to 90 words in natural conversational Bangladeshi Bengali (like a friendly TV news presenter, NO emojis, NO URLs spoken aloud, NO bullet symbols). Start with an attention-grabbing hook, state vacancy, education & deadline clearly, tell viewers the apply link is in the description, and end with a warm subscribe CTA.",
  "yt_title": "Catchy Bengali YouTube Shorts title under 85 chars ending with #Shorts",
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
              temperature: 0.7,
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
          hook_headline: String(parsed.hook_headline).slice(0, 72),
          speech_script: String(parsed.speech_script).replace(/[*#_`]/g, "").trim(),
          yt_title: String(parsed.yt_title || fallback.yt_title).slice(0, 96),
          yt_tags: Array.isArray(parsed.yt_tags) && parsed.yt_tags.length >= 5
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

function buildSlideHtml({ slideNum, totalSlides, badge, headline, bodyHtml, footerNote, logoUri, sealUri, accent }) {
  const pct = Math.round((slideNum / totalSlides) * 100);
  return `<!DOCTYPE html><html lang="bn"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@500;600;700&display=swap" rel="stylesheet">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body {
  width:1080px; height:1920px; overflow:hidden; position:relative;
  font-family: 'Hind Siliguri', sans-serif; color:#ffffff;
  background: radial-gradient(circle at 20% 15%, ${accent} 0%, #064e3b 38%, #0f172a 78%, #020617 100%);
  display:flex; flex-direction:column; justify-content:space-between; padding:78px 64px 110px;
}
.orb1 { position:absolute; width:760px; height:760px; border-radius:50%; top:-180px; right:-200px;
  background:radial-gradient(circle, rgba(250,204,21,0.22), transparent 68%); }
.orb2 { position:absolute; width:820px; height:820px; border-radius:50%; bottom:-240px; left:-220px;
  background:radial-gradient(circle, rgba(56,189,248,0.22), transparent 68%); }
.topbar { display:flex; align-items:center; justify-content:space-between; z-index:2; }
.brand { display:flex; align-items:center; gap:20px; background:rgba(15,23,42,0.72);
  border:2px solid rgba(255,255,255,0.2); border-radius:999px; padding:14px 28px 14px 16px; }
.brand img { width:62px; height:62px; border-radius:50%; background:#fff; padding:4px; }
.brand span { font-size:32px; font-weight:700; color:#f8fafc; }
.live { background:#dc2626; color:#fff; font-size:30px; font-weight:700; padding:14px 30px;
  border-radius:999px; box-shadow:0 8px 30px rgba(220,38,38,0.55); letter-spacing:0.5px; }
.center { z-index:2; display:flex; flex-direction:column; align-items:center; text-align:center; gap:40px; }
.org-ring { width:250px; height:250px; border-radius:50%; background:#ffffff; padding:22px;
  border:12px solid #facc15; box-shadow:0 24px 70px rgba(0,0,0,0.5);
  display:flex; align-items:center; justify-content:center; }
.org-ring img { width:100%; height:100%; object-fit:contain; }
.cat-pill { display:inline-block; background:rgba(250,204,21,0.18); color:#fde047;
  border:2px solid #facc15; font-size:34px; font-weight:700; padding:10px 34px; border-radius:999px; }
h1 { font-size:74px; line-height:1.18; font-weight:700; color:#ffffff;
  text-shadow:0 6px 24px rgba(0,0,0,0.45); max-width:940px; }
.card { width:100%; background:rgba(15,23,42,0.78); border:3px solid rgba(255,255,255,0.18);
  border-radius:36px; padding:48px 46px; box-shadow:0 24px 65px rgba(0,0,0,0.45); text-align:left; }
.row { display:flex; align-items:center; justify-content:space-between; padding:24px 0;
  border-bottom:2px solid rgba(255,255,255,0.12); font-size:40px; }
.row:last-child { border-bottom:none; }
.label { color:#94a3b8; font-weight:600; }
.val { color:#facc15; font-weight:700; text-align:right; max-width:58%; }
.big-cta { text-align:center; }
.big-cta .sub-btn { display:inline-block; margin-top:26px; background:#dc2626; color:#fff;
  font-size:46px; font-weight:700; padding:22px 58px; border-radius:24px;
  box-shadow:0 16px 40px rgba(220,38,38,0.55); border:4px solid #fca5a5; }
.footer { z-index:2; display:flex; flex-direction:column; gap:20px; }
.ticker { background:#1e73be; border:2px solid rgba(255,255,255,0.3); border-radius:22px;
  padding:22px 32px; text-align:center; font-size:34px; font-weight:700; color:#ffffff; }
.progress-wrap { width:100%; height:14px; background:rgba(255,255,255,0.18); border-radius:999px; overflow:hidden; }
.progress-fill { width:${pct}%; height:100%; background:linear-gradient(90deg, #facc15, #38bdf8); border-radius:999px; }
</style></head><body>
<div class="orb1"></div><div class="orb2"></div>
<div class="topbar">
  <div class="brand"><img src="${sealUri}" /><span>বিডি সরকারি চাকরি</span></div>
  <div class="live">● ব্রেকিং ২০২৬</div>
</div>
<div class="center">
  <div class="org-ring"><img src="${logoUri}" /></div>
  <div class="cat-pill">${escapeHtml(badge)}</div>
  <h1>${escapeHtml(headline)}</h1>
  <div class="card">${bodyHtml}</div>
</div>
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
  ]).toString().trim();
  const sec = parseFloat(out);
  return Number.isFinite(sec) && sec > 3 ? sec : 28;
}

async function main() {
  const chrome = findChrome();
  const { job } = await fetchCandidateJob();
  console.log(`🎬 Generating Short for: ${job.title}`);

  const scriptData = await generateScriptWithGemini(job);
  const logoUri = await fetchLogoDataUri(job.image_url);
  const sealUri = `data:image/png;base64,${fs.readFileSync(path.join(ROOT, "frontend", "public", "icon-512.png")).toString("base64")}`;

  // 1. Generate Humanized Bangladeshi Bengali Voiceover (Gemini 2.5 Flash Native Audio TTS -> Edge fallback)
  const scriptTxt = path.join(OUT_DIR, "speech.txt");
  const voiceMp3 = path.join(OUT_DIR, "voice.mp3");
  fs.writeFileSync(scriptTxt, scriptData.speech_script, "utf8");
  const voices = ["Kore", "Puck", "Aoede", "Charon"];
  const pickedVoice = voices[new Date().getHours() % voices.length];
  execFileSync("python", [
    path.join(ROOT, "scripts", "youtube", "tts_human.py"),
    scriptTxt,
    voiceMp3,
    pickedVoice,
  ], { stdio: "inherit" });

  const duration = getAudioDurationSec(voiceMp3);
  console.log(`🎙️ Voiceover ready (${pickedVoice}, ${duration.toFixed(1)}s)`);

  // 2. Render 4 studio-grade 1080x1920 PNG slides
  const slidesSpec = [
    {
      accent: "#006A4E",
      badge: `📢 ${scriptData.org_badge}`,
      headline: scriptData.hook_headline,
      bodyHtml: `<div class="row"><span class="label">পদসংখ্যা</span><span class="val">${escapeHtml(scriptData.vacancy_text)}</span></div>
                 <div class="row"><span class="label">আবেদনের শেষ তারিখ</span><span class="val">${escapeHtml(scriptData.deadline_text)}</span></div>`,
      footerNote: "🔗 সরাসরি আবেদন লিংক ডেসক্রিপশনে দেওয়া আছে",
    },
    {
      accent: "#1e3a8a",
      badge: "✅ যোগ্যতা ও বিস্তারিত",
      headline: "কারা আবেদন করতে পারবেন?",
      bodyHtml: `<div class="row"><span class="label">শিক্ষাগত যোগ্যতা</span><span class="val">${escapeHtml(scriptData.education_text)}</span></div>
                 <div class="row"><span class="label">চাকরির ধরন</span><span class="val">${escapeHtml(scriptData.org_badge)}</span></div>
                 <div class="row"><span class="label">আবেদন মাধ্যম</span><span class="val">অনলাইন / বিজ্ঞপ্তি অনুযায়ী</span></div>`,
      footerNote: "🌐 ভিজিট করুন: bd-chakri-portal.vercel.app",
    },
    {
      accent: "#0f766e",
      badge: "⏰ সময়সীমা ও ফ্রি টুলস",
      headline: "দেরি না করে আজই আবেদন করুন!",
      bodyHtml: `<div class="row"><span class="label">শেষ তারিখ</span><span class="val">${escapeHtml(scriptData.deadline_text)}</span></div>
                 <div class="row"><span class="label">ফ্রি জব টুলস</span><span class="val">৩০০×৩০০ ছবি ও বয়স হিসাব</span></div>`,
      footerNote: "📱 অ্যাপ ইনস্টল করুন: bd-chakri-portal.vercel.app",
    },
    {
      accent: "#7f1d1d",
      badge: "🔔 প্রতিদিন নতুন সরকারি চাকরি",
      headline: "সবার আগে আপডেট পেতে সাবস্ক্রাইব করুন!",
      bodyHtml: `<div class="big-cta">
                   <div style="font-size:38px;color:#e2e8f0;line-height:1.45;">প্রতিদিন সরকারি, ব্যাংক, পুলিশ ও ডিফেন্স চাকরির সঠিক খবর পান সবার আগে</div>
                   <div class="sub-btn">▶ SUBSCRIBE &amp; 🔔 BELL</div>
                 </div>`,
      footerNote: "👇 ডেসক্রিপশনে থাকা লিংকে ক্লিক করে আবেদন করুন",
    },
  ];

  const slidePaths = [];
  for (let i = 0; i < slidesSpec.length; i++) {
    const htmlPath = path.join(OUT_DIR, `slide_${i + 1}.html`);
    const pngPath = path.join(OUT_DIR, `slide_${i + 1}.png`);
    const html = buildSlideHtml({
      slideNum: i + 1,
      totalSlides: slidesSpec.length,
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
  console.log(`🖼️ Rendered ${slidePaths.length} studio slides (1080x1920)`);

  // 3. Assemble smooth 30fps animated MP4 with FFmpeg (subtle zoom + clean crossfades + soft ambient bed)
  const outMp4 = path.join(OUT_DIR, "short.mp4");
  const totalSec = duration + 0.8;
  const segDur = totalSec / slidePaths.length;
  const fade = 0.4;

  // Build filter_complex with subtle smooth motion & xfade transitions
  const d0 = segDur + fade;
  const d1 = segDur + fade;
  const d2 = segDur + fade;
  const d3 = segDur + fade;
  const off1 = segDur;
  const off2 = segDur * 2;
  const off3 = segDur * 3;

  const filterComplex = [
    `[0:v]scale=1140:2026,zoompan=z='min(zoom+0.0005,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${Math.ceil(d0 * 30)}:s=1080x1920:fps=30,format=yuv420p[v0]`,
    `[1:v]scale=1140:2026,zoompan=z='min(zoom+0.0005,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${Math.ceil(d1 * 30)}:s=1080x1920:fps=30,format=yuv420p[v1]`,
    `[2:v]scale=1140:2026,zoompan=z='min(zoom+0.0005,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${Math.ceil(d2 * 30)}:s=1080x1920:fps=30,format=yuv420p[v2]`,
    `[3:v]scale=1140:2026,zoompan=z='min(zoom+0.0005,1.06)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${Math.ceil(d3 * 30)}:s=1080x1920:fps=30,format=yuv420p[v3]`,
    `[v0][v1]xfade=transition=fade:duration=${fade}:offset=${off1.toFixed(2)}[x01]`,
    `[x01][v2]xfade=transition=slideleft:duration=${fade}:offset=${off2.toFixed(2)}[x02]`,
    `[x02][v3]xfade=transition=fade:duration=${fade}:offset=${off3.toFixed(2)}[vout]`,
    `[4:a]volume=1.12[va]`,
    `aevalsrc=0.015*sin(2*PI*196*t)+0.010*sin(2*PI*293.66*t):s=44100:d=${totalSec.toFixed(2)},lowpass=f=420,afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0, totalSec - 1.5).toFixed(2)}:d=1.5[bg]`,
    `[va][bg]amix=inputs=2:duration=first:dropout_transition=2[aout]`,
  ].join(";");

  execFileSync("ffmpeg", [
    "-y",
    "-i", slidePaths[0],
    "-i", slidePaths[1],
    "-i", slidePaths[2],
    "-i", slidePaths[3],
    "-i", voiceMp3,
    "-filter_complex", filterComplex,
    "-map", "[vout]",
    "-map", "[aout]",
    "-t", totalSec.toFixed(2),
    "-c:v", "libx264",
    "-preset", "veryfast",
    "-crf", "22",
    "-pix_fmt", "yuv420p",
    "-c:a", "aac",
    "-b:a", "192k",
    "-movflags", "+faststart",
    outMp4,
  ], { stdio: "inherit" });

  const meta = {
    slug: job.slug,
    job_title: job.title,
    apply_url: `${SITE_URL}/jobs/${job.slug}`,
    voice: pickedVoice,
    duration_sec: Number(totalSec.toFixed(1)),
    yt_title: scriptData.yt_title,
    yt_description: scriptData.yt_description,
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
