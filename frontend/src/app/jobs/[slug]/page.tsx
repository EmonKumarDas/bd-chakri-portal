import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Flame,
  Globe,
  GraduationCap,
  Images,
  Users,
} from "lucide-react";
import { fetchJobDetail, formatBengaliDate, toBnDigits } from "../../../lib/api";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildJobPostingJsonLd,
} from "../../../lib/seo";
import { Navbar } from "../../../components/Navbar";
import { Footer } from "../../../components/Footer";
import { JobDetailActions } from "../../../components/JobDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const response = await fetchJobDetail(slug);
  if (!response) {
    return { title: "বিজ্ঞপ্তি পাওয়া যায়নি" };
  }
  const job = response.data;
  const canonical = absoluteUrl(`/jobs/${job.slug}`);
  const description =
    job.summary ||
    `${job.title} — শিক্ষাগত যোগ্যতা, পদসংখ্যা, আবেদন পদ্ধতি ও শেষ তারিখ দেখুন।`;

  return {
    title: job.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      url: canonical,
      title: job.title,
      description,
      publishedTime: job.published_at,
      modifiedTime: job.updated_at,
      ...(job.image_url ? { images: [{ url: job.image_url, alt: job.title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: job.title,
      description,
      ...(job.image_url ? { images: [job.image_url] } : {}),
    },
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const response = await fetchJobDetail(slug);

  if (!response) {
    notFound();
  }

  const job = response.data;
  const jobPostingLd = buildJobPostingJsonLd(job);
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "হোম", path: "/" },
    { name: job.primary_type_label_bn, path: `/category/${job.primary_type}` },
    { name: job.title, path: `/jobs/${job.slug}` },
  ]);

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <main className="mx-auto max-w-[1220px] px-4 pt-6 sm:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[#64748b]">
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-semibold text-[#1e73be] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            হোম
          </Link>
          <span>/</span>
          <Link
            href={`/category/${job.primary_type}`}
            className="font-semibold text-[#334155] hover:text-[#1e73be]"
          >
            {job.primary_type_label_bn}
          </Link>
        </nav>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Main Circular Column */}
          <article className="lg:col-span-8">
            <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-7">
              {/* Top Pills */}
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Link
                  href={`/category/${job.primary_type}`}
                  className="inline-flex items-center rounded-full bg-[#ecfdf5] px-3 py-0.5 text-xs font-bold text-[#047857] hover:bg-emerald-100"
                >
                  {job.primary_type_label_bn}
                </Link>

                {job.is_hot && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#fdba74] bg-[#fff7ed] px-2.5 py-0.5 text-xs font-bold text-[#9a3412]">
                    <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-600" />
                    হট জব
                  </span>
                )}

                {job.is_online_apply && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-xs font-semibold text-[#1d4ed8]">
                    <Globe className="h-3.5 w-3.5" />
                    অনলাইন আবেদন
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold leading-snug text-[#0f172a] sm:text-3xl">
                {job.title}
              </h1>

              {/* Quick Summary Box */}
              <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#1e73be]" />
                  <div>
                    <div className="text-xs text-[#64748b]">পদসংখ্যা</div>
                    <div className="text-sm font-bold text-[#0f172a]">
                      {job.vacancy_label || "বিজ্ঞপ্তি দেখুন"}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
                  <div>
                    <div className="text-xs text-[#64748b]">শিক্ষাগত যোগ্যতা</div>
                    <div className="text-sm font-bold text-[#0f172a]">
                      {job.education_levels.length > 0
                        ? job.education_levels.slice(0, 3).join(", ")
                        : "বিজ্ঞপ্তি অনুযায়ী"}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <div className="text-xs text-[#64748b]">আবেদনের শেষ সময়</div>
                    <div className="text-sm font-bold text-[#0f172a]">
                      {job.deadline_text || "চলমান"}
                      {job.days_left !== null && job.days_left >= 0 && (
                        <span className="ml-1.5 text-xs text-red-600">
                          (
                          {job.days_left === 0
                            ? "আজ শেষ"
                            : `${toBnDigits(job.days_left)} দিন বাকি`}
                          )
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 border-b border-[#e2e8f0] pb-4 text-xs text-[#64748b]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  প্রকাশিত: {formatBengaliDate(job.published_at)}
                </span>
                <span>সর্বশেষ আপডেট: {formatBengaliDate(job.updated_at)}</span>
              </div>

              {/* Circular Content */}
              <div
                className="circular-prose mt-6"
                dangerouslySetInnerHTML={{ __html: job.content_html }}
              />
            </div>
          </article>

          {/* Right Sidebar */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="sticky top-20 space-y-5">
              {/* Actions Card */}
              <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                <h2 className="mb-3 text-sm font-bold text-[#0f172a]">
                  আবেদন ও সংরক্ষণ
                </h2>
                <JobDetailActions job={job} />
              </div>

              {/* Circular Images */}
              {job.images.length > 0 && (
                <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[#0f172a]">
                    <Images className="h-4 w-4 text-[#1e73be]" />
                    বিজ্ঞপ্তির ছবি ({toBnDigits(job.images.length)})
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5">
                    {job.images.slice(0, 6).map((imgUrl, idx) => (
                      <a
                        key={imgUrl}
                        href={imgUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group aspect-[4/3] overflow-hidden rounded-xl border border-[#e2e8f0] bg-[#f8fafc]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={`বিজ্ঞপ্তির ছবি ${idx + 1}`}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Jobs */}
              {job.related.length > 0 && (
                <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <h2 className="mb-3 border-b border-[#f1f5f9] pb-2 text-sm font-bold text-[#0f172a]">
                    আরও {job.primary_type_label_bn}
                  </h2>
                  <ul className="divide-y divide-[#f1f5f9]">
                    {job.related.map((rel) => (
                      <li key={rel.id} className="py-2.5 first:pt-0 last:pb-0">
                        <Link
                          href={`/jobs/${rel.slug}`}
                          className="line-clamp-2 text-sm font-semibold text-[#1e293b] hover:text-[#1e73be]"
                        >
                          {rel.title}
                        </Link>
                        <span className="mt-0.5 block text-xs text-[#64748b]">
                          {formatBengaliDate(rel.published_at)}
                          {rel.vacancy_label ? ` · ${rel.vacancy_label}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
