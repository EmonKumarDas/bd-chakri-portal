/**
 * Cloudflare Pages Edge Function (functions/[[path]].js)
 * 1. Serves /api/jobs directly from Cloudflare Dhaka Edge via Firestore REST API (<150ms, never hangs!)
 * 2. Proxies all other pages cleanly to Vercel with automatic URL rewriting to *.pages.dev
 */

const ORIGIN_HOST = "bd-chakri-portal.vercel.app";
const ORIGIN_URL = `https://${ORIGIN_HOST}`;
const FIRESTORE_INDEX_URL =
  "https://firestore.googleapis.com/v1/projects/bd-chakri-portal-2026/databases/(default)/documents/meta/jobs_index";

let cachedJobs = null;
let cachedAt = 0;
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

export async function onRequest(context) {
  const { request } = context;
  const reqUrl = new URL(request.url);

  // Canonical SEO 301 redirect: www.bdgovtchakri.com -> https://bdgovtchakri.com
  if (reqUrl.hostname === "www.bdgovtchakri.com") {
    reqUrl.hostname = "bdgovtchakri.com";
    return Response.redirect(reqUrl.toString(), 301);
  }

  // Instant Dhaka-edge /api/jobs handler for pagination, search & filters!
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

  // Pages Functions bypass Cloudflare's normal static cache. Without this
  // explicit cache every visitor waits for the Vercel proxy response, which
  // can take ~20 seconds on Bangladesh routes even when Vercel has a cache hit.
  // This portal has no personalised HTML, so cache public page responses at the
  // edge for five minutes. Do not cache Next.js RSC flight requests.
  const isCacheablePage =
    request.method === "GET" && !reqUrl.searchParams.has("_rsc");
  const edgeCache = caches.default;
  const cacheKey = new Request(reqUrl.toString(), { method: "GET" });

  if (isCacheablePage) {
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set("X-Edge-Cache", "HIT");
      return new Response(cached.body, {
        status: cached.status,
        statusText: cached.statusText,
        headers,
      });
    }
  }

  const cacheResponse = (response) => {
    if (!isCacheablePage || !response.ok) return response;

    const headers = new Headers(response.headers);
    headers.set("Cache-Control", PAGE_CACHE_CONTROL);
    headers.set("X-Edge-Cache", "MISS");
    const cacheableResponse = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
    context.waitUntil(edgeCache.put(cacheKey, cacheableResponse.clone()));
    return cacheableResponse;
  };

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

  const init = {
    method: request.method,
    headers: forwardHeaders,
    redirect: "manual",
    signal: AbortSignal.timeout(12000),
    ...(request.method === "GET" || request.method === "HEAD"
      ? { cf: { cacheTtl: 180, cacheEverything: true } }
      : {}),
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  const upstream = await fetch(targetUrl.toString(), init);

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
    respHeaders.delete("content-length");
    respHeaders.delete("content-encoding");
    return cacheResponse(new Response(bodyText, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: respHeaders,
    }));
  }

  return cacheResponse(new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: respHeaders,
  }));
}
