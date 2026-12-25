import type { MetadataRoute } from "next";
import { fetchJobs, fetchJobTypes } from "../lib/api";
import { fetchBlogsFromFirestore, isFirestoreConfigured } from "../lib/firestore";
import { absoluteUrl } from "../lib/seo";

export const revalidate = 300;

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
      url: absoluteUrl("/blog"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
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
    {
      url: absoluteUrl("/age-calculator"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/photo-resizer"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/teletalk-sms"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/salary-calculator"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/gpa-calculator"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/taka-in-words"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: absoluteUrl("/about"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/contact"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/privacy-policy"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: absoluteUrl("/disclaimer"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  try {
    const [typesRes, jobsFirstPage, blogs] = await Promise.all([
      fetchJobTypes(),
      fetchJobs({ page: 1, limit: 100 }),
      isFirestoreConfigured() ? fetchBlogsFromFirestore() : Promise.resolve([]),
    ]);

    const extraPages = Math.min(20, Math.max(0, jobsFirstPage.meta.total_pages - 1));
    const remainingJobPages =
      extraPages > 0
        ? await Promise.all(
            Array.from({ length: extraPages }, (_, idx) =>
              fetchJobs({ page: idx + 2, limit: 100 })
            )
          )
        : [];

    const allJobs = [
      ...jobsFirstPage.data,
      ...remainingJobPages.flatMap((p) => p.data),
    ];

    const categoryRoutes: MetadataRoute.Sitemap = typesRes.data.map((t) => ({
      url: absoluteUrl(`/category/${t.id}`),
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    }));

    const blogRoutes: MetadataRoute.Sitemap = blogs.map((b) => {
      const mod = new Date(b.updated_at || b.published_at);
      return {
        url: absoluteUrl(`/blog/${b.slug}`),
        lastModified: Number.isNaN(mod.getTime()) ? now : mod,
        changeFrequency: "weekly",
        priority: 0.8,
      };
    });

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

    return [...staticRoutes, ...categoryRoutes, ...blogRoutes, ...jobRoutes];
  } catch {
    return staticRoutes;
  }
}
