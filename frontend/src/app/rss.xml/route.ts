import { fetchJobs } from "../../lib/api";
import { fetchBlogsFromFirestore, isFirestoreConfigured } from "../../lib/firestore";
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME } from "../../lib/seo";

export const revalidate = 300;

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc822(dateInput?: string): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

export async function GET() {
  const siteUrl = absoluteUrl("/");
  const feedUrl = absoluteUrl("/rss.xml");

  const [jobsRes, blogs] = await Promise.all([
    fetchJobs({ limit: 25, page: 1 }).catch(() => ({ data: [] })),
    isFirestoreConfigured()
      ? fetchBlogsFromFirestore().catch(() => [])
      : Promise.resolve([]),
  ]);

  const items: string[] = [];

  for (const b of blogs.slice(0, 10)) {
    const link = absoluteUrl(`/blog/${b.slug}`);
    items.push(`    <item>
      <title>${escapeXml(b.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${toRfc822(b.published_at)}</pubDate>
      <category>${escapeXml(b.category || "ক্যারিয়ার ব্লগ")}</category>
      <description>${escapeXml(b.excerpt || b.title)}</description>
    </item>`);
  }

  for (const job of jobsRes.data) {
    const link = absoluteUrl(`/jobs/${job.slug}`);
    const desc = `${job.summary || job.title}${
      job.deadline_text ? ` | শেষ তারিখ: ${job.deadline_text}` : ""
    }${job.vacancy_label ? ` | পদসংখ্যা: ${job.vacancy_label}` : ""}`;
    items.push(`    <item>
      <title>${escapeXml(job.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${toRfc822(job.published_at)}</pubDate>
      <category>${escapeXml(job.primary_type_label_bn || "সরকারি চাকরি")}</category>
      <description>${escapeXml(desc)}</description>
    </item>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)} — সরকারি ও বেসরকারি চাকরির খবর</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>bn-BD</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${items.join("\n")}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
