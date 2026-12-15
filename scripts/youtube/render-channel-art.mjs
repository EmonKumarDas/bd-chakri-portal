#!/usr/bin/env node
/**
 * Generates broadcast-quality YouTube Channel Logo (800x800) and Cover Banner (2560x1440)
 * using headless Chrome + Hind Siliguri Bengali font.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "assets", "youtube");
fs.mkdirSync(OUT_DIR, { recursive: true });

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No headless Chrome/Edge browser found.");
}

const chrome = findChrome();
const iconB64 = fs
  .readFileSync(path.join(ROOT, "frontend", "public", "icon-512.png"))
  .toString("base64");

function renderHtml(html, outFile, width, height) {
  const tmpHtml = path.join(OUT_DIR, `_tmp_${width}x${height}.html`);
  fs.writeFileSync(tmpHtml, html, "utf8");
  const fileUrl = `file:///${tmpHtml.replace(/\\/g, "/")}`;
  execFileSync(chrome, [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--hide-scrollbars",
    "--virtual-time-budget=4000",
    `--window-size=${width},${height}`,
    `--screenshot=${outFile}`,
    fileUrl,
  ]);
  fs.unlinkSync(tmpHtml);
  console.log(`✅ Rendered ${outFile} (${width}x${height})`);
}

// 1. Channel Logo (800x800)
const logoHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
* { margin:0; padding:0; box-sizing:border-box; }
body { width:800px; height:800px; display:flex; align-items:center; justify-content:center;
  background: radial-gradient(circle at 30% 25%, #059669 0%, #006A4E 55%, #022c22 100%);
  font-family: 'Segoe UI', sans-serif; }
.ring { width:680px; height:680px; border-radius:50%; background:#ffffff;
  border: 22px solid #facc15; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
  display:flex; align-items:center; justify-content:center; overflow:hidden; padding:26px; }
img { width:100%; height:100%; object-fit:contain; }
</style></head><body><div class="ring"><img src="data:image/png;base64,${iconB64}" /></div></body></html>`;

// 2. Channel Cover Banner (2560x1440 — text strictly inside 1546x423 mobile-safe center zone!)
const bannerHtml = `<!DOCTYPE html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@500;700&display=swap" rel="stylesheet">
<style>
* { margin:0; padding:0; box-sizing:border-box; }
body { width:2560px; height:1440px; display:flex; align-items:center; justify-content:center;
  background: linear-gradient(135deg, #022c22 0%, #006A4E 42%, #0f172a 75%, #1e3a8a 100%);
  font-family: 'Hind Siliguri', sans-serif; color:#fff; position:relative; overflow:hidden; }
.glow1 { position:absolute; width:900px; height:900px; border-radius:50%;
  background: radial-gradient(circle, rgba(250,204,21,0.18), transparent 70%); top:-200px; left:-100px; }
.glow2 { position:absolute; width:1000px; height:1000px; border-radius:50%;
  background: radial-gradient(circle, rgba(56,189,248,0.22), transparent 70%); bottom:-250px; right:-100px; }
.safe { width:1480px; height:400px; display:flex; align-items:center; gap:52px; z-index:2;
  padding: 28px 54px; border-radius: 36px;
  background: rgba(15, 23, 42, 0.55); border: 3px solid rgba(255,255,255,0.18);
  box-shadow: 0 24px 80px rgba(0,0,0,0.45); }
.seal { width:270px; height:270px; border-radius:50%; background:#fff; padding:12px;
  border:10px solid #facc15; flex-shrink:0; box-shadow:0 12px 35px rgba(0,0,0,0.4); }
.seal img { width:100%; height:100%; object-fit:contain; }
.text { flex:1; }
.badge { display:inline-block; background:#ef4444; color:#fff; font-size:26px; font-weight:700;
  padding:6px 22px; border-radius:999px; letter-spacing:0.5px; margin-bottom:14px; }
h1 { font-size:84px; font-weight:700; line-height:1.12; color:#ffffff; text-shadow:0 4px 18px rgba(0,0,0,0.4); }
h1 span { color:#facc15; }
.sub { font-size:36px; font-weight:500; color:#e2e8f0; margin-top:10px; }
.url { margin-top:16px; display:inline-block; background:#1e73be; color:#fff; font-size:28px;
  font-weight:700; padding:8px 26px; border-radius:14px; border:2px solid rgba(255,255,255,0.35); }
</style></head><body>
<div class="glow1"></div><div class="glow2"></div>
<div class="safe">
  <div class="seal"><img src="data:image/png;base64,${iconB64}" /></div>
  <div class="text">
    <div class="badge">● প্রতিদিন লাইভ নিয়োগ বিজ্ঞপ্তি ২০২৬</div>
    <h1>বিডি <span>সরকারি চাকরি</span></h1>
    <div class="sub">সরকারি, ব্যাংক, পুলিশ, ডিফেন্স, এনজিও ও প্রাইভেট চাকরির দ্রুত আপডেট</div>
    <div class="url">🌐 bd-chakri-portal.vercel.app · সাবস্ক্রাইব করুন 🔔</div>
  </div>
</div>
</body></html>`;

renderHtml(logoHtml, path.join(OUT_DIR, "channel-logo-800x800.png"), 800, 800);
renderHtml(bannerHtml, path.join(OUT_DIR, "channel-banner-2560x1440.png"), 2560, 1440);
