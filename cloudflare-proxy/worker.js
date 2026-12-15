/**
 * Cloudflare Dhaka-Edge Reverse Proxy Worker for বিডি সরকারি চাকরি (BD Chakri Portal)
 *
 * Solves Bangladesh mobile carrier (GP, Robi, Banglalink, Teletalk, Airtel) routing/DNS blocks
 * on *.vercel.app by serving the entire Next.js portal through Cloudflare's Bangladesh PoP
 * with edge caching and automatic URL rewriting (canonicals, sitemap, RSS, redirects).
 */

const ORIGIN_HOST = "bd-chakri-portal.vercel.app";
const ORIGIN_URL = `https://${ORIGIN_HOST}`;

export default {
  async fetch(request) {
    const reqUrl = new URL(request.url);
    const proxyHost = reqUrl.host;
    const targetUrl = new URL(reqUrl.pathname + reqUrl.search, ORIGIN_URL);

    // Clone headers and point Host to Vercel origin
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
    // Rewrite any upstream Location redirects back to the Cloudflare domain
    const loc = respHeaders.get("location");
    if (loc && loc.includes(ORIGIN_HOST)) {
      respHeaders.set("location", loc.replaceAll(ORIGIN_HOST, proxyHost));
    }

    const contentType = (respHeaders.get("content-type") || "").toLowerCase();
    const isTextRewriteable =
      contentType.includes("text/html") ||
      contentType.includes("application/xml") ||
      contentType.includes("text/xml") ||
      contentType.includes("application/rss+xml") ||
      contentType.includes("text/plain") ||
      contentType.includes("application/manifest+json");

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
  },
};
