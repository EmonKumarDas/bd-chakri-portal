/**
 * Cloudflare Pages Edge Function (functions/[[path]].js)
 * 1. Serves /api/jobs directly from Cloudflare Dhaka Edge via Firestore REST API (<150ms, never hangs!)
 * 2. Proxies all other pages cleanly to Vercel with automatic URL rewriting to *.pages.dev
 */

const ORIGIN_HOST = "bd-chakri-portal.vercel.app";
const ORIGIN_URL = `https://${ORIGIN_HOST}`;
const FIRESTORE_INDEX_URL =
  "https://firestore.googleapis.com/v1/projects/bd-chakri-portal-2026/databases/(default)/documents/meta/jobs_index";
const FIRESTORE_BLOGS_URL =
  "https://firestore.googleapis.com/v1/projects/bd-chakri-portal-2026/databases/(default)/documents/meta/blogs_index";

let cachedJobs = null;
let cachedAt = 0;
let cachedBlogs = null;
let cachedBlogsAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;
const PAGE_CACHE_CONTROL = "public, max-age=60, s-maxage=300, stale-while-revalidate=86400";

function decodeFirestoreValue(val) {
  if (!val || typeof val !== "object") return null;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("nullValue" in val) return null;
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map(decodeFirestoreValue);
  }
  if ("mapValue" in val) {
    const out = {};
    const fields = val.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

async function getJobsIndex() {
  const now = Date.now();
  if (cachedJobs && now - cachedAt < CACHE_TTL_MS) {
    return cachedJobs;
  }
  const res = await fetch(FIRESTORE_INDEX_URL, {
    cf: { cacheTtl: 180, cacheEverything: true },
  });
  if (!res.ok) {
    throw new Error(`Firestore REST error: ${res.status}`);
  }
  const doc = await res.json();
  const items = decodeFirestoreValue(doc?.fields?.items) || [];
  cachedJobs = items;
  cachedAt = now;
  return items;
}

async function handleApiJobs(reqUrl) {
  const sp = reqUrl.searchParams;
  const type = sp.get("type") || "all";
  const qLower = (sp.get("q") || "").trim().toLowerCase();
  const edu = sp.get("edu") || "all";
  const deadline = sp.get("deadline") || "all";
  const hot = sp.get("hot") === "true";
  const online = sp.get("online") === "true";
  const page = Math.max(1, Number(sp.get("page") || "1") || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get("limit") || "15") || 15));

  const allJobs = await getJobsIndex();
  const filtered = allJobs.filter((job) => {
    if (type && type !== "all" && !(job.types || []).includes(type)) return false;
    if (hot && !job.is_hot) return false;
    if (online && !job.is_online_apply) return false;
    if (edu && edu !== "all" && !(job.education_levels || []).includes(edu)) return false;
    if (deadline && deadline !== "all") {
      if (deadline === "active" && job.days_left !== null && job.days_left < 0) return false;
      if (deadline === "today" && job.days_left !== 0) return false;
      if (deadline === "3days" && (job.days_left === null || job.days_left < 0 || job.days_left > 3)) return false;
      if (deadline === "24h" && !job.is_new) return false;
    }
    if (qLower) {
      const blob = `${job.title || ""} ${job.summary || ""} ${job.primary_type_label_bn || ""} ${(job.education_levels || []).join(" ")}`.toLowerCase();
      if (!blob.includes(qLower)) return false;
    }
    return true;
  });

  const total = filtered.length;
  const total_pages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const data = filtered.slice(start, start + limit);

  return new Response(
    JSON.stringify({
      success: true,
      data,
      meta: { total, page, limit, total_pages },
    }),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=60, s-maxage=180",
      },
    }
  );
}

function escapeXml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function getBlogsIndex() {
  const now = Date.now();
  if (cachedBlogs && now - cachedBlogsAt < CACHE_TTL_MS) {
    return cachedBlogs;
  }
  const res = await fetch(FIRESTORE_BLOGS_URL, {
    cf: { cacheTtl: 180, cacheEverything: true },
  });
  if (!res.ok) return [];
  const doc = await res.json();
  const items = decodeFirestoreValue(doc?.fields?.items) || [];
  cachedBlogs = items;
  cachedBlogsAt = now;
  return items;
}

async function handleSitemapXml(reqUrl) {
  const base = `https://${reqUrl.host}`;
  const [jobs, blogs] = await Promise.all([getJobsIndex(), getBlogsIndex()]);
  const nowIso = new Date().toISOString();

  const staticPaths = [
    ["/", "hourly", "1.0"],
    ["/blog", "daily", "0.9"],
    ["/notice-board", "hourly", "0.9"],
    ["/eligible-jobs", "daily", "0.85"],
    ["/tools", "weekly", "0.85"],
    ["/age-calculator", "weekly", "0.9"],
    ["/photo-resizer", "weekly", "0.9"],
    ["/teletalk-sms", "weekly", "0.9"],
    ["/salary-calculator", "weekly", "0.85"],
    ["/about", "monthly", "0.5"],
    ["/contact", "monthly", "0.5"],
    ["/privacy-policy", "monthly", "0.4"],
    ["/disclaimer", "monthly", "0.4"],
  ];

  const categories = [
    "government",
    "defence",
    "bank",
    "education",
    "ngo",
    "pharma",
    "private",
    "online-apply",
    "exam-notice",
  ];

  const urls = [];
  for (const [p, freq, prio] of staticPaths) {
    urls.push(`<url><loc>${base}${p}</loc><lastmod>${nowIso}</lastmod><changefreq>${freq}</changefreq><priority>${prio}</priority></url>`);
  }
  for (const c of categories) {
    urls.push(`<url><loc>${base}/category/${c}</loc><lastmod>${nowIso}</lastmod><changefreq>hourly</changefreq><priority>0.9</priority></url>`);
  }
  for (const b of blogs) {
    if (!b?.slug) continue;
    const mod = b.updated_at || b.published_at || nowIso;
    urls.push(`<url><loc>${base}/blog/${escapeXml(b.slug)}</loc><lastmod>${escapeXml(mod)}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
  }
  const seen = new Set();
  for (const j of jobs) {
    if (!j?.slug || seen.has(j.slug)) continue;
    seen.add(j.slug);
    const mod = j.updated_at || j.published_at || nowIso;
    const prio = j.is_hot ? "0.85" : "0.75";
    urls.push(`<url><loc>${base}/jobs/${escapeXml(j.slug)}</loc><lastmod>${escapeXml(mod)}</lastmod><changefreq>daily</changefreq><priority>${prio}</priority></url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=180, s-maxage=300",
    },
  });
}

async function handleRssXml(reqUrl) {
  const base = `https://${reqUrl.host}`;
  const [jobs, blogs] = await Promise.all([getJobsIndex(), getBlogsIndex()]);
  const items = [];

  for (const b of blogs.slice(0, 10)) {
    const link = `${base}/blog/${b.slug}`;
    const d = b.published_at ? new Date(b.published_at) : new Date();
    const pub = Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
    items.push(`    <item>
      <title>${escapeXml(b.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pub}</pubDate>
      <category>${escapeXml(b.category || "ক্যারিয়ার ব্লগ")}</category>
      <description>${escapeXml(b.excerpt || b.title)}</description>
    </item>`);
  }

  for (const j of jobs.slice(0, 25)) {
    const link = `${base}/jobs/${j.slug}`;
    const d = j.published_at ? new Date(j.published_at) : new Date();
    const pub = Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
    const desc = `${j.summary || j.title}${j.deadline_text ? ` | শেষ তারিখ: ${j.deadline_text}` : ""}${j.vacancy_label ? ` | পদসংখ্যা: ${j.vacancy_label}` : ""}`;
    items.push(`    <item>
      <title>${escapeXml(j.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pub}</pubDate>
      <category>${escapeXml(j.primary_type_label_bn || "সরকারি চাকরি")}</category>
      <description>${escapeXml(desc)}</description>
    </item>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>বিডি সরকারি চাকরি — সরকারি ও বেসরকারি চাকরির খবর</title>
    <link>${base}/</link>
    <description>বাংলাদেশের সকল সরকারি, ব্যাংক, ডিফেন্স, এনজিও, বিশ্ববিদ্যালয় ও প্রাইভেট চাকরির নিয়োগ বিজ্ঞপ্তি এবং ফ্রি জব টুলস।</description>
    <language>bn-BD</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=180, s-maxage=300",
    },
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  const reqUrl = new URL(request.url);

  // Canonical SEO 301 redirect: www.bdgovtchakri.com -> https://bdgovtchakri.com
  if (reqUrl.hostname === "www.bdgovtchakri.com") {
    reqUrl.hostname = "bdgovtchakri.com";
    return Response.redirect(reqUrl.toString(), 301);
  }

  // Serve bundled static assets (CSS, JS, WOFF2 fonts, icons, manifest, sw.js)
  // directly from Cloudflare Pages CDN in ~5ms without hitting Vercel!
  if (
    env &&
    env.ASSETS &&
    (reqUrl.pathname.startsWith("/_next/static/") ||
      reqUrl.pathname === "/manifest.webmanifest" ||
      reqUrl.pathname === "/sw.js" ||
      reqUrl.pathname === "/favicon.ico" ||
      reqUrl.pathname === "/robots.txt" ||
      reqUrl.pathname.startsWith("/icon") ||
      reqUrl.pathname === "/apple-icon.png")
  ) {
    try {
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes && assetRes.status !== 404) {
        return assetRes;
      }
    } catch {
      // Fall through to origin proxy if ASSETS lookup fails
    }
  }

  // Serve static root assets directly from Cloudflare Pages ASSETS (never proxy to slow origin)
  const isStaticRootAsset =
    reqUrl.pathname === "/favicon.ico" ||
    reqUrl.pathname === "/icon.png" ||
    reqUrl.pathname === "/apple-icon.png" ||
    reqUrl.pathname === "/og-image.png" ||
    reqUrl.pathname === "/sw.js" ||
    reqUrl.pathname === "/manifest.webmanifest" ||
    reqUrl.pathname === "/bdchakri2026indexnowkey.txt" ||
    reqUrl.pathname === "/googlea1d8f01a3b347dc5.html" ||
    /^\/icon-\d+\.png$/.test(reqUrl.pathname);

  if (isStaticRootAsset && context.env && context.env.ASSETS) {
    const assetRes = await context.env.ASSETS.fetch(request);
    if (assetRes.ok) {
      const h = new Headers(assetRes.headers);
      h.set("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
      h.set("X-Edge-Asset", "HIT");
      return new Response(assetRes.body, { status: 200, headers: h });
    }
  }

  // Instant Dhaka-edge /api/jobs, /sitemap.xml, and /rss.xml handlers!
  if (reqUrl.pathname === "/api/jobs") {
    try {
      return await handleApiJobs(reqUrl);
    } catch (err) {
      return new Response(
        JSON.stringify({ success: false, error: String(err), data: [], meta: { total: 0, page: 1, limit: 15, total_pages: 1 } }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  }

  if (reqUrl.pathname === "/robots.txt") {
    const base = `https://${reqUrl.host}`;
    const body = `User-Agent: *\nAllow: /\nDisallow: /api/\nDisallow: /saved-jobs\n\nUser-Agent: Googlebot\nAllow: /\n\nUser-Agent: Bingbot\nAllow: /\n\nUser-Agent: OAI-SearchBot\nAllow: /\n\nUser-Agent: PerplexityBot\nAllow: /\n\nHost: ${base}\nSitemap: ${base}/sitemap.xml\n`;
    return new Response(body, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      },
    });
  }

  if (reqUrl.pathname === "/sitemap.xml") {
    return await handleSitemapXml(reqUrl);
  }

  if (reqUrl.pathname === "/rss.xml") {
    return await handleRssXml(reqUrl);
  }

  // Serve Next.js /_next/image directly from Cloudflare Edge Cache (avoids slow Vercel origin!)
  if (reqUrl.pathname === "/_next/image") {
    const imgUrl = reqUrl.searchParams.get("url");
    if (imgUrl && (imgUrl.startsWith("https://") || imgUrl.startsWith("http://"))) {
      try {
        const imgRes = await fetch(imgUrl, {
          headers: { "User-Agent": "Mozilla/5.0" },
          cf: { cacheTtl: 86400, cacheEverything: true },
          signal: AbortSignal.timeout(8000),
        });
        if (imgRes.ok) {
          const h = new Headers(imgRes.headers);
          h.set("Cache-Control", "public, max-age=86400, s-maxage=604800");
          return new Response(imgRes.body, { status: 200, headers: h });
        }
      } catch {
        // fall through to origin if needed
      }
    }
  }

  // Pages Functions bypass Cloudflare's normal static cache. Without this
  // explicit cache every visitor waits for the Vercel proxy response, which
  // can take ~20 seconds on Bangladesh routes even when Vercel has a cache hit.
  // This portal has no personalised HTML, so cache public page responses at the
  // edge for five minutes. Do not cache Next.js RSC flight requests.
  // Cache BOTH full HTML GETs and Next.js App Router ?_rsc= client-navigation
  // payloads in Cloudflare's edge cache (with Stale-While-Revalidate) so in-app
  // clicks never stall waiting on the Vercel origin.
  // Normalize Next.js's random ?_rsc=<token> so all visitors share the same cache entry.
  const isCacheablePage = request.method === "GET";
  const edgeCache = caches.default;
  const cacheUrl = new URL(reqUrl.toString());
  cacheUrl.searchParams.set("__cfv", "4");
  if (cacheUrl.searchParams.has("_rsc")) {
    cacheUrl.searchParams.delete("_rsc");
    cacheUrl.searchParams.set("__rsc", "1");
  }
  const cacheKey = new Request(cacheUrl.toString(), { method: "GET" });

  const proxyHost = reqUrl.host;
  const targetUrl = new URL(reqUrl.pathname + reqUrl.search, ORIGIN_URL);

  const forwardHeaders = new Headers();
  forwardHeaders.set("Host", ORIGIN_HOST);
  forwardHeaders.set("X-Forwarded-Host", proxyHost);
  forwardHeaders.set("X-Forwarded-Proto", "https");
  const ua = request.headers.get("user-agent");
  if (ua) forwardHeaders.set("user-agent", ua);
  const accept = request.headers.get("accept");
  if (accept) forwardHeaders.set("accept", accept);
  const acceptLang = request.headers.get("accept-language");
  if (acceptLang) forwardHeaders.set("accept-language", acceptLang);
  for (const h of ["rsc", "next-router-state-tree", "next-router-prefetch", "next-router-segment-prefetch"]) {
    const val = request.headers.get(h);
    if (val) forwardHeaders.set(h, val);
  }

  const makeInit = (timeoutMs) => {
    const reqInit = {
      method: request.method,
      headers: forwardHeaders,
      redirect: "manual",
      signal: AbortSignal.timeout(timeoutMs),
    };
    if (request.method !== "GET" && request.method !== "HEAD") {
      reqInit.body = request.body;
    }
    return reqInit;
  };

  async function fetchAndBuildResponse() {
    let upstream;
    let lastError;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        upstream = await fetch(targetUrl.toString(), makeInit(4500));
        if (upstream.status < 500 || attempt === 2) break;
      } catch (err) {
        lastError = err;
        if (attempt === 2) {
          return new Response(
            `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta http-equiv="refresh" content="2"><title>লোড হচ্ছে — বিডি সরকারি চাকরি</title></head><body style="font-family:sans-serif;text-align:center;padding:3rem"><h2>পেজটি পুনরায় লোড হচ্ছে...</h2><p>অনুগ্রহ করে ২ সেকেন্ড অপেক্ষা করুন অথবা রিলোড দিন।</p></body></html>`,
            {
              status: 503,
              headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Retry-After": "2",
                "X-Origin-Error": String(lastError || "timeout"),
              },
            }
          );
        }
      }
    }

    const respHeaders = new Headers(upstream.headers);
    const loc = respHeaders.get("location");
    if (loc && loc.includes(ORIGIN_HOST)) {
      respHeaders.set("location", loc.replaceAll(ORIGIN_HOST, proxyHost));
    }

    const ct = (respHeaders.get("content-type") || "").toLowerCase();
    const isTextRewriteable =
      ct.includes("text/html") ||
      ct.includes("application/xml") ||
      ct.includes("text/xml") ||
      ct.includes("application/rss+xml") ||
      ct.includes("text/plain") ||
      ct.includes("application/manifest+json");

    if (isTextRewriteable) {
      let bodyText = await upstream.text();
      if (bodyText.includes(ORIGIN_HOST)) {
        bodyText = bodyText.replaceAll(ORIGIN_HOST, proxyHost);
      }
      if (ct.includes("text/html") && /bdgovtjob\.net/i.test(bodyText)) {
        // Never allow any <a> link on bdgovtchakri.com to redirect visitors to bdgovtjob.net
        bodyText = bodyText.replace(
          /<a\b([^>]*?)href=(["'])https?:\/\/(?:www\.)?bdgovtjob\.net[^"']*\2([^>]*)>/gi,
          '<a$1href="#circular-content"$3>'
        );
        bodyText = bodyText.replace(
          /(<a\b[^>]*?href="#circular-content"[^>]*?)\s+target="_blank"/gi,
          "$1"
        );
      }
      respHeaders.delete("content-length");
      respHeaders.delete("content-encoding");
      return new Response(bodyText, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: respHeaders,
      });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: respHeaders,
    });
  }

  const storeInEdgeCache = async (response) => {
    if (!isCacheablePage || !response.ok) return response;
    const headers = new Headers(response.headers);
    // Strip Vary so Cloudflare caches.default always hits regardless of client headers
    headers.delete("vary");
    headers.delete("set-cookie");
    headers.set("Cache-Control", "public, max-age=60, s-maxage=86400");
    headers.set("X-Cached-At", String(Date.now()));
    headers.set("X-Edge-Cache", "MISS");
    const cacheableResponse = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
    await edgeCache.put(cacheKey, cacheableResponse.clone());
    return cacheableResponse;
  };

  if (isCacheablePage) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      const cachedTs = Number(cached.headers.get("X-Cached-At") || "0");
      const isStale = Date.now() - cachedTs > CACHE_TTL_MS;
      if (isStale) {
        context.waitUntil(
          fetchAndBuildResponse()
            .then((fresh) => storeInEdgeCache(fresh))
            .catch(() => {})
        );
      }
      const headers = new Headers(cached.headers);
      headers.set("X-Edge-Cache", isStale ? "STALE" : "HIT");
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers,
      });
    }
  }

  const freshResponse = await fetchAndBuildResponse();
  if (isCacheablePage && freshResponse.ok) {
    const headers = new Headers(freshResponse.headers);
    headers.delete("vary");
    headers.delete("set-cookie");
    headers.set("Cache-Control", "public, max-age=60, s-maxage=86400");
    headers.set("X-Cached-At", String(Date.now()));
    headers.set("X-Edge-Cache", "MISS");
    const toReturn = new Response(freshResponse.body, {
      status: freshResponse.status,
      statusText: freshResponse.statusText,
      headers,
    });
    context.waitUntil(edgeCache.put(cacheKey, toReturn.clone()));
    return toReturn;
  }
  return freshResponse;
}
