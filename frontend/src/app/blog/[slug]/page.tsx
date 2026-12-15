import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Calendar, Clock } from "lucide-react";
import { fetchBlogDetailFromFirestore } from "../../../lib/firestore";
import { formatBengaliDate, toBnDigits } from "../../../lib/api";
import {
  absoluteUrl,
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
} from "../../../lib/seo";
import { Navbar } from "../../../components/Navbar";
import { Footer } from "../../../components/Footer";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await fetchBlogDetailFromFirestore(slug);
  if (!result) return { title: "আর্টিকেল পাওয়া যায়নি" };

  const { blog } = result;
  const canonical = absoluteUrl(`/blog/${blog.slug}`);
  return {
    title: blog.title,
    description: blog.excerpt,
    keywords: blog.tags,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      url: canonical,
      title: blog.title,
      description: blog.excerpt,
      publishedTime: blog.published_at,
      modifiedTime: blog.updated_at || blog.published_at,
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await fetchBlogDetailFromFirestore(slug);
  if (!result) notFound();

  const { blog, related } = result;
  const articleLd = buildArticleJsonLd(blog);
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "হোম", path: "/" },
    { name: "ক্যারিয়ার ব্লগ", path: "/blog" },
    { name: blog.title, path: `/blog/${blog.slug}` },
  ]);

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <main className="mx-auto max-w-[1150px] px-4 pt-6 sm:px-6">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-2 text-sm text-[#475569]"
        >
          <Link
            href="/blog"
            className="inline-flex items-center gap-1 font-semibold text-[#155a96] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            সব ব্লগ
          </Link>
          <span>/</span>
          <span className="truncate font-semibold text-[#0f172a]">
            {blog.category}
          </span>
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <article className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8 lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[#ecfdf5] px-3 py-0.5 font-bold text-[#065f46]">
                {blog.category}
              </span>
              <span className="inline-flex items-center gap-1 text-[#475569]">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {formatBengaliDate(blog.published_at)}
              </span>
              <span className="inline-flex items-center gap-1 text-[#475569]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {toBnDigits(blog.reading_minutes)} মিনিট পড়া
              </span>
            </div>

            <h1 className="text-2xl font-bold leading-snug text-[#0f172a] sm:text-3xl">
              {blog.title}
            </h1>

            <p className="mt-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 text-sm leading-relaxed text-[#334155]">
              {blog.excerpt}
            </p>

            <div
              className="circular-prose mt-6"
              dangerouslySetInnerHTML={{ __html: blog.content_html }}
            />

            {blog.tags.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#e2e8f0] pt-4">
                {blog.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#f1f5f9] px-3 py-1 text-xs font-semibold text-[#334155]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </article>

          <aside className="space-y-5 lg:col-span-4">
            <div className="sticky top-20 space-y-5">
              <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#0f172a]">
                  <BookOpen
                    className="h-4 w-4 text-[#155a96]"
                    aria-hidden="true"
                  />
                  সাম্প্রতিক আরও আর্টিকেল
                </h2>
                <ul className="divide-y divide-[#f1f5f9]">
                  {related.map((item) => (
                    <li key={item.slug} className="py-2.5 first:pt-0 last:pb-0">
                      <Link
                        href={`/blog/${item.slug}`}
                        className="line-clamp-2 text-sm font-semibold text-[#1e293b] hover:text-[#155a96]"
                      >
                        {item.title}
                      </Link>
                      <span className="mt-0.5 block text-xs text-[#475569]">
                        {formatBengaliDate(item.published_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5">
                <h2 className="mb-2 text-sm font-bold text-[#0f172a]">
                  চাকরিপ্রার্থীদের ফ্রি টুলস
                </h2>
                <p className="mb-3 text-xs text-[#475569]">
                  বয়স হিসাব, টেলিটক ৩০০×৩০০ ছবি ও স্বাক্ষর রিসাইজার, পে-স্কেল বেতন ও SMS জেনারেটর।
                </p>
                <Link
                  href="/tools"
                  className="block rounded-xl bg-[#155a96] px-4 py-2.5 text-center text-xs font-bold text-white hover:bg-[#1e73be]"
                >
                  সব টুলস ব্যবহার করুন →
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
