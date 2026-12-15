import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Calendar, Clock } from "lucide-react";
import { fetchBlogsFromFirestore } from "../../lib/firestore";
import { formatBengaliDate, toBnDigits } from "../../lib/api";
import { absoluteUrl, buildBreadcrumbJsonLd } from "../../lib/seo";
import { Navbar } from "../../components/Navbar";
import { Footer } from "../../components/Footer";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "চাকরির প্রস্তুতি ও ক্যারিয়ার ব্লগ ২০২৬ — দৈনিক গাইড ও সার্কুলার বিশ্লেষণ",
  description:
    "সরকারি চাকরি, ব্যাংক, ডিফেন্স, এনজিও ও বিশ্ববিদ্যালয় নিয়োগের দৈনিক সার্কুলার সারাংশ, পরীক্ষার প্রস্তুতি গাইড এবং আবেদনের শেষ সময়ের অ্যালার্ট।",
  alternates: { canonical: absoluteUrl("/blog") },
};

export default async function BlogIndexPage() {
  const blogs = await fetchBlogsFromFirestore();
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "হোম", path: "/" },
    { name: "ক্যারিয়ার ব্লগ", path: "/blog" },
  ]);

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <main className="mx-auto max-w-[1050px] px-4 pt-6 sm:px-6">
        <header className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eff6ff] text-[#155a96]">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0f172a]">
                ক্যারিয়ার ও চাকরির প্রস্তুতি ব্লগ
              </h1>
              <p className="text-sm text-[#475569]">
                প্রতিদিন সকাল, দুপুর ও রাতে প্রকাশিত নতুন চাকরির সারাংশ, সেক্টর গাইড এবং ডেডলাইন অ্যালার্ট ({toBnDigits(blogs.length)}টি আর্টিকেল)
              </p>
            </div>
          </div>
        </header>

        {blogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-12 text-center text-sm text-[#475569]">
            নতুন ব্লগ আর্টিকেল শীঘ্রই প্রকাশিত হচ্ছে।
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {blogs.map((blog) => (
              <article
                key={blog.slug}
                className="flex flex-col justify-between rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#93c5fd] hover:shadow-[0_4px_14px_rgba(30,115,190,0.08)]"
              >
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[#ecfdf5] px-2.5 py-0.5 font-bold text-[#065f46]">
                      {blog.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#475569]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {toBnDigits(blog.reading_minutes)} মিনিট পড়া
                    </span>
                  </div>

                  <h2 className="text-lg font-bold leading-snug text-[#0f172a]">
                    <Link
                      href={`/blog/${blog.slug}`}
                      className="hover:text-[#155a96]"
                    >
                      {blog.title}
                    </Link>
                  </h2>

                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#475569]">
                    {blog.excerpt}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#e2e8f0] pt-3 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatBengaliDate(blog.published_at)}
                  </span>
                  <Link
                    href={`/blog/${blog.slug}`}
                    className="font-bold text-[#155a96] hover:underline"
                  >
                    পুরোটা পড়ুন →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
