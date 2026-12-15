import type { MetadataRoute } from "next";
import { fetchJobs, fetchJobTypes } from "../lib/api";
import { absoluteUrl } from "../lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 1.0,
    },
    {
      url: absoluteUrl("/notice-board"),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/eligible-jobs"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/tools"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
  ];

  try {
    const [typesRes, jobsPage1, jobsPage2] = await Promise.all([
      fetchJobTypes(),
      fetchJobs({ page: 1, limit: 100 }),
      fetchJobs({ page: 2, limit: 100 }),
    ]);

    const categoryRoutes: MetadataRoute.Sitemap = typesRes.data.map((t) => ({
      url: absoluteUrl(`/category/${t.id}`),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    }));

    const allJobs = [...jobsPage1.data, ...jobsPage2.data];
    const seen = new Set<string>();
    const jobRoutes: MetadataRoute.Sitemap = [];

    for (const job of allJobs) {
      if (seen.has(job.slug)) continue;
      seen.add(job.slug);
      const modified = new Date(job.updated_at || job.published_at);
      jobRoutes.push({
        url: absoluteUrl(`/jobs/${job.slug}`),
        lastModified: Number.isNaN(modified.getTime()) ? now : modified,
        changeFrequency: "daily",
        priority: job.is_hot ? 0.85 : 0.75,
      });
    }

    return [...staticRoutes, ...categoryRoutes, ...jobRoutes];
  } catch {
    return staticRoutes;
  }
}
