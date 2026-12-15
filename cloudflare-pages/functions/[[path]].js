/**
 * Cloudflare Pages Edge Function (functions/[[path]].js)
 * Serves বিডি সরকারি চাকরি (BD Chakri Portal) on *.pages.dev — verified HTTP 200
 * across Bangladesh mobile data carriers (GP, Robi, Banglalink, Teletalk, Airtel).
 */

const ORIGIN_HOST = "bd-chakri-portal.vercel.app";
const ORIGIN_URL = `https://${ORIGIN_HOST}`;

export async function onRequest(context) {
  const { request } = context;
  const reqUrl = new URL(request.url);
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
