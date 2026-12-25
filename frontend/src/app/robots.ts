import type { MetadataRoute } from "next";
import { getSiteUrl } from "../lib/seo";

const SHARED_DISALLOW = [
  "/api/jobs",
  "/api/rust/",
  "/saved-jobs",
  "/*?q=",
  "/*?tab=",
  "/*?hot=",
];

const SHARED_ALLOW = ["/", "/api/image-proxy"];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: SHARED_ALLOW,
        disallow: SHARED_DISALLOW,
      },
      {
        userAgent: ["Googlebot", "Bingbot", "OAI-SearchBot", "PerplexityBot"],
        allow: SHARED_ALLOW,
        disallow: SHARED_DISALLOW,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
