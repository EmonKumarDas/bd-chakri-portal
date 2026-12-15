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

  const proxyHost = reqUrl.host;
  const targetUrl = new URL(reqUrl.pathname + reqUrl.search, ORIGIN_URL);

  const forwardHeaders = new Headers(request.headers);
  forwardHeaders.set("Host", ORIGIN_HOST);
  forwardHeaders.set("X-Forwarded-Host", proxyHost);
  forwardHeaders.set("X-Forwarded-Proto", "https");
  forwardHeaders.delete("cf-connecting-ip");

  const init = {
    method: request.method,
    headers: forwardHeaders,
    redirect: "manual",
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
