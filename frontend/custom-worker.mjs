import openNextWorker, {
  DOQueueHandler,
  DOShardedTagCache,
  BucketCachePurge,
} from "./.open-next/worker.js";

export { DOQueueHandler, DOShardedTagCache, BucketCachePurge };

const CANONICAL_ORIGIN = "https://bdgovtchakri.com";
const PROD_HOSTS = new Set(["bdgovtchakri.com", "www.bdgovtchakri.com"]);

const TOOL_TAB_ROUTES = {
  age: "/age-calculator",
  photo: "/photo-resizer",
  salary: "/salary-calculator",
  sms: "/teletalk-sms",
  gpa: "/gpa-calculator",
  taka: "/taka-in-words",
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isProdHost = PROD_HOSTS.has(url.hostname.toLowerCase());
    const forwardedProto = request.headers.get("x-forwarded-proto");
    const isHttp = url.protocol === "http:" || forwardedProto === "http";
    const isWww = url.hostname.toLowerCase() === "www.bdgovtchakri.com";

    let targetPathname = url.pathname;
    const targetParams = new URLSearchParams(url.searchParams);
    let changed = false;

    // 1. Canonical tool route redirect: /tools?tab=<slug> -> /<clean-tool-slug>
    if (targetPathname === "/tools" || targetPathname === "/tools/") {
      const tab = (targetParams.get("tab") || "").toLowerCase();
      if (Object.prototype.hasOwnProperty.call(TOOL_TAB_ROUTES, tab)) {
        targetPathname = TOOL_TAB_ROUTES[tab];
        targetParams.delete("tab");
        changed = true;
      }
    }

    // 2. Strip trailing slash on non-root paths
    if (targetPathname.length > 1 && targetPathname.endsWith("/")) {
      targetPathname = targetPathname.replace(/\/+$/, "");
      changed = true;
    }

    // 3. Enforce single-hop 301 for http:// -> https://, www. -> apex, or path normalization
    if ((isProdHost && (isHttp || isWww)) || changed) {
      const base = isProdHost ? CANONICAL_ORIGIN : url.origin;
      const qs = targetParams.toString();
      const destination = `${base}${targetPathname}${qs ? `?${qs}` : ""}`;
      return new Response(null, {
        status: 301,
        headers: {
          Location: destination,
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    return openNextWorker.fetch(request, env, ctx);
  },
};
