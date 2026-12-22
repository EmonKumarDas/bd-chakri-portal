import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Calendar, FileCheck } from "lucide-react";
import { fetchJobs, formatBengaliDate, toBnDigits } from "../../lib/api";
import { absoluteUrl, buildBreadcrumbJsonLd } from "../../lib/seo";
import { Navbar } from "../../components/Navbar";
import { Footer } from "../../components/Footer";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "নোটিশ বোর্ড, পরীক্ষার সময়সূচী ও ফলাফল ২০২৬",
  description:
    "সকল সরকারি ও ব্যাংক চাকরির পরীক্ষার তারিখ, প্রবেশপত্র ডাউনলোড, লিখিত ও মৌখিক পরীক্ষার ফলাফল এবং নিয়োগপত্র সংক্রান্ত সর্বশেষ নোটিশ।",
  keywords: [
    "পরীক্ষার সময়সূচী ২০২৬",
    "চাকরির ফলাফল ২০২৬",
    "প্রবেশপত্র ডাউনলোড",
    "bd govt notice 2026",
    "admit card download bd",
  ],
  alternates: { canonical: absoluteUrl("/notice-board") },
  openGraph: {
    title: "নোটিশ বোর্ড, পরীক্ষার সময়সূচী ও ফলাফল ২০২৬",
    description:
      "সকল সরকারি ও ব্যাংক চাকরির পরীক্ষার তারিখ, প্রবেশপত্র ডাউনলোড ও ফলাফল নোটিশ।",
    url: absoluteUrl("/notice-board"),
    type: "website",
    locale: "bn_BD",
  },
};

export default async function NoticeBoardPage() {
  const res = await fetchJobs({ type: "exam-notice", limit: 30, page: 1 });
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "হোম", path: "/" },
    { name: "নোটিশ বোর্ড", path: "/notice-board" },
  ]);

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <main className="mx-auto max-w-[1000px] px-4 pt-6 sm:px-6">
        <div className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eff6ff] text-[#1e73be]">
              <Bell className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0f172a]">
                নোটিশ বোর্ড ও পরীক্ষার সময়সূচী
              </h1>
              <p className="text-sm text-[#64748b]">
                পরীক্ষার তারিখ, প্রবেশপত্র, লিখিত ও মৌখিক পরীক্ষার ফলাফল এবং নিয়োগপত্র সংক্রান্ত সকল নোটিশ ({toBnDigits(res.meta.total)}টি)
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {res.data.map((notice) => (
            <article
              key={notice.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-[#93c5fd] sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-bold text-orange-800">
                    <FileCheck className="h-3 w-3" />
                    নোটিশ / ফলাফল
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[#64748b]">
                    <Calendar className="h-3 w-3" />
                    {formatBengaliDate(notice.published_at)}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[#0f172a]">
                  <a
                    href={`/jobs/${notice.slug}`}
                    className="hover:text-[#1e73be]"
                  >
                    {notice.title}
                  </a>
                </h2>
                {notice.summary && (
                  <p className="mt-1 line-clamp-2 text-sm text-[#475569]">
                    {notice.summary}
                  </p>
                )}
              </div>

              <a
                href={`/jobs/${notice.slug}`}
                className="shrink-0 rounded-xl bg-[#eff6ff] px-4 py-2 text-center text-sm font-bold text-[#1e73be] hover:bg-[#1e73be] hover:text-white"
              >
                বিস্তারিত →
              </a>
            </article>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
