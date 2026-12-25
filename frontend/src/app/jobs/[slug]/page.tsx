import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  Bell,
  Calendar,
  Clock,
  ExternalLink,
  Flame,
  Globe,
  GraduationCap,
  Images,
  Info,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { fetchJobDetail, formatBengaliDate, toBnDigits } from "../../../lib/api";
import {
  extractDirectApplyUrl,
  rewriteToOwnImageProxy,
  sanitizeCircularHtml,
} from "../../../lib/sanitizeCircularHtml";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildJobFaqJsonLd,
  buildJobPostingJsonLd,
  buildJobSeoMeta,
  buildNoticeArticleJsonLd,
} from "../../../lib/seo";
import { Navbar } from "../../../components/Navbar";
import { Footer } from "../../../components/Footer";
import { JobDetailActions } from "../../../components/JobDetailClient";

export const revalidate = 300;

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
  const directApplyUrl = extractDirectApplyUrl(job);
  const directApplyHost = directApplyUrl
    ? (() => {
        try {
          return new URL(directApplyUrl).hostname.replace(/^www\./i, "");
        } catch {
          return null;
        }
      })()
    : null;
  const seoMeta = buildJobSeoMeta(job, directApplyHost);

  const proxiedImage = job.image_url
    ? absoluteUrl(rewriteToOwnImageProxy(job.image_url))
    : undefined;

  return {
    title: { absolute: seoMeta.title },
    description: seoMeta.description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "bn_BD",
      url: canonical,
      title: seoMeta.title,
      description: seoMeta.description,
      publishedTime: job.published_at,
      modifiedTime: job.updated_at,
      ...(proxiedImage ? { images: [{ url: proxiedImage, alt: job.title }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: seoMeta.title,
      description: seoMeta.description,
      ...(proxiedImage ? { images: [proxiedImage] } : {}),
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
  const canonicalUrl = absoluteUrl(`/jobs/${job.slug}`);
  const directApplyUrl = extractDirectApplyUrl(job);
  const directApplyHost = directApplyUrl
    ? (() => {
        try {
          return new URL(directApplyUrl).hostname.replace(/^www\./i, "");
        } catch {
          return null;
        }
      })()
    : null;
  const cleanedHtml = sanitizeCircularHtml(job.content_html, canonicalUrl);
  const seoMeta = buildJobSeoMeta(job, directApplyHost);
  const isExpiredLongAgo = job.days_left !== null && job.days_left < -7;
  const primaryLd =
    seoMeta.isNotice || isExpiredLongAgo
      ? buildNoticeArticleJsonLd(job)
      : buildJobPostingJsonLd(job);
  const faqLd = buildJobFaqJsonLd(job, Boolean(directApplyUrl));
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(primaryLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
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

              {/* Direct Apply Button / Notice directly under the heading */}
              <div className="mt-4">
                {directApplyUrl ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50/70 p-3.5 sm:px-4">
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                        অনলাইনে সরাসরি আবেদন চালু আছে
                      </div>
                      {directApplyHost && (
                        <div className="mt-0.5 truncate text-xs font-medium text-emerald-900/80">
                          অফিসিয়াল পোর্টাল: {directApplyHost}
                        </div>
                      )}
                    </div>
                    <a
                      href={directApplyUrl}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-md"
                    >
                      সরাসরি আবেদন করুন
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 sm:px-4">
                    <div className="flex items-start gap-2.5">
                      <Info
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-semibold leading-snug text-amber-950">
                        সরাসরি অনলাইনে আবেদন করার লিংক নেই — আবেদন কীভাবে করবেন তা নিচে বিস্তারিত পড়ে দেখুন।
                      </p>
                    </div>
                    <a
                      href="#circular-content"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100"
                    >
                      বিস্তারিত দেখুন
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>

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

              <div className="mt-3 flex flex-wrap items-center gap-4 border-b border-[#e2e8f0] pb-4 text-xs text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  প্রকাশিত: {formatBengaliDate(job.published_at)}
                </span>
                <span>সর্বশেষ আপডেট: {formatBengaliDate(job.updated_at)}</span>
              </div>

              {/* Semantic 2-column summary table for Google organic table snippets */}
              <section className="mt-5 overflow-hidden rounded-xl border border-[#e2e8f0]">
                <h2 className="border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-sm font-bold text-[#0f172a]">
                  এক নজরে {seoMeta.isNotice ? "নোটিশের তথ্য" : "নিয়োগ বিজ্ঞপ্তি"}
                </h2>
                <table className="w-full text-left text-sm">
                  <tbody className="divide-y divide-[#f1f5f9]">
                    <tr className="bg-white">
                      <th scope="row" className="w-2/5 px-4 py-2.5 font-semibold text-[#475569]">
                        প্রতিষ্ঠানের নাম
                      </th>
                      <td className="px-4 py-2.5 font-bold text-[#0f172a]">
                        {seoMeta.orgName}
                      </td>
                    </tr>
                    <tr className="bg-[#f8fafc]/60">
                      <th scope="row" className="px-4 py-2.5 font-semibold text-[#475569]">
                        পদসংখ্যা
                      </th>
                      <td className="px-4 py-2.5 font-semibold text-[#0f172a]">
                        {job.vacancy_label || "মূল বিজ্ঞপ্তি দেখুন"}
                      </td>
                    </tr>
                    <tr className="bg-white">
                      <th scope="row" className="px-4 py-2.5 font-semibold text-[#475569]">
                        শিক্ষাগত যোগ্যতা
                      </th>
                      <td className="px-4 py-2.5 text-[#0f172a]">
                        {job.education_levels.length > 0
                          ? job.education_levels.join(", ")
                          : "বিজ্ঞপ্তি অনুযায়ী"}
                      </td>
                    </tr>
                    {seoMeta.salaryLabel && (
                      <tr className="bg-[#f8fafc]/60">
                        <th scope="row" className="px-4 py-2.5 font-semibold text-[#475569]">
                          বেতন স্কেল
                        </th>
                        <td className="px-4 py-2.5 font-semibold text-[#047857]">
                          {seoMeta.salaryLabel}
                        </td>
                      </tr>
                    )}
                    <tr className="bg-white">
                      <th scope="row" className="px-4 py-2.5 font-semibold text-[#475569]">
                        আবেদনের শেষ সময়
                      </th>
                      <td className="px-4 py-2.5 font-bold text-amber-800">
                        {job.deadline_text || "চলমান"}
                      </td>
                    </tr>
                    <tr className="bg-[#f8fafc]/60">
                      <th scope="row" className="px-4 py-2.5 font-semibold text-[#475569]">
                        অফিসিয়াল আবেদন পোর্টাল
                      </th>
                      <td className="px-4 py-2.5">
                        {directApplyUrl && directApplyHost ? (
                          <a
                            href={directApplyUrl}
                            target="_blank"
                            rel="nofollow noopener noreferrer"
                            className="font-bold text-[#155a96] hover:underline"
                          >
                            {directApplyHost} ↗
                          </a>
                        ) : (
                          <span className="text-[#475569]">নিচে মূল বিজ্ঞপ্তিতে দেখুন</span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </section>

              {/* Unique Editorial Analysis, Apply Steps & Exam Prep Guide */}
              <section className="mt-5 rounded-2xl border border-[#bfdbfe] bg-[#f8fbff] p-5">
                <h2 className="text-base font-bold text-[#0f172a]">
                  সার্কুলার সংক্ষিপ্ত বিশ্লেষণ, আবেদনের ধাপ ও পরীক্ষার প্রস্তুতি
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#334155]">
                  {job.ai_guide?.summary_bn ||
                    `${job.title} — এই নিয়োগ বিজ্ঞপ্তিতে আগ্রহী ও যোগ্য প্রার্থীরা নির্ধারিত সময়ের মধ্যে আবেদন করতে পারবেন। নিচে আবেদনের মূল ধাপ ও প্রস্তুতি কৌশল দেওয়া হলো।`}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#e2e8f0] bg-white p-3.5">
                    <h3 className="mb-2 text-sm font-bold text-[#155a96]">
                      আবেদনের ধাপসমূহ
                    </h3>
                    <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-[#334155]">
                      {(job.ai_guide?.apply_steps?.length
                        ? job.ai_guide.apply_steps
                        : [
                            "মূল বিজ্ঞপ্তি থেকে পদের শিক্ষাগত যোগ্যতা ও জেলা কোটা যাচাই করুন।",
                            "বয়স ক্যালকুলেটর দিয়ে বিজ্ঞপ্তির নির্ধারিত তারিখে বয়স নিশ্চিত করুন।",
                            "টেলিটক বা নির্ধারিত পোর্টালে ৩০০×৩০০ ছবি ও ৩০০×৮০ স্বাক্ষর দিয়ে আবেদন সাবমিট করুন।",
                            "নির্ধারিত সময়ের মধ্যে আবেদন ফি জমা দিয়ে Applicant's Copy সংরক্ষণ করুন।",
                          ]
                      ).map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="rounded-xl border border-[#e2e8f0] bg-white p-3.5">
                    <h3 className="mb-2 text-sm font-bold text-[#065f46]">
                      পরীক্ষার প্রস্তুতি টিপস
                    </h3>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#334155]">
                      {(job.ai_guide?.exam_tips?.length
                        ? job.ai_guide.exam_tips
                        : [
                            "বাংলা, ইংরেজি, সাধারণ গণিত ও বাংলাদেশ বিষয়াবলির বিগত সালের প্রশ্ন অনুশীলন করুন।",
                            "লিখিত ও মৌখিক পরীক্ষার সময়সূচী জানতে নিয়মিত নোটিশ বোর্ড চেক করুন।",
                            "পদসংশ্লিষ্ট ব্যবহারিক বা কম্পিউটার দক্ষতা (যদি থাকে) আগে থেকেই অনুশীলন করুন।",
                          ]
                      ).map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2 text-xs">
                  <Link
                    href="/age-calculator"
                    className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1 font-bold text-[#155a96] hover:border-[#155a96]"
                  >
                    বয়স যাচাই করুন →
                  </Link>
                  <Link
                    href="/photo-resizer"
                    className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1 font-bold text-[#065f46] hover:border-[#065f46]"
                  >
                    ৩০০×৩০০ ছবি রিসাইজ →
                  </Link>
                  <Link
                    href="/teletalk-sms"
                    className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1 font-bold text-[#155a96] hover:border-[#155a96]"
                  >
                    টেলিটক SMS ফরম্যাট →
                  </Link>
                </div>
              </section>

              {/* Circular Content */}
              <div
                id="circular-content"
                className="circular-prose mt-6"
                dangerouslySetInnerHTML={{
                  __html: cleanedHtml,
                }}
              />

              {/* Professional Updates & Tools Hub (replaces unstyled competitor social links) */}
              <section className="mt-8 rounded-2xl border border-[#bfdbfe] bg-gradient-to-br from-[#eff6ff] via-white to-[#f0fdf4] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1e73be]/10 px-3 py-1 text-xs font-bold text-[#155a96]">
                      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      নিয়মিত চাকরির আপডেট পান
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-[#0f172a]">
                      সবার আগে চাকরির খবর, পরীক্ষার সময়সূচি ও ফ্রি জব টুলস
                    </h2>
                    <p className="mt-1 text-xs text-[#475569]">
                      বিডি সরকারি চাকরি (bdgovtchakri.com)-এ প্রতিদিনের সর্বশেষ নিয়োগ বিজ্ঞপ্তি ও আবেদনের প্রস্তুতিমূলক সেবা এক জায়গায়।
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Link
                    href="/notice-board"
                    className="group flex items-center gap-3.5 rounded-xl border border-[#cbd5e1] bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#1e73be] hover:bg-[#f0f7ff] hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#1e73be] transition-colors group-hover:bg-[#1e73be] group-hover:text-white">
                      <Bell className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0f172a] group-hover:text-[#155a96]">
                        নোটিশ বোর্ড
                      </div>
                      <div className="text-xs text-[#64748b]">
                        পরীক্ষার সময়সূচি ও ফলাফল
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/eligible-jobs"
                    className="group flex items-center gap-3.5 rounded-xl border border-[#cbd5e1] bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-[#ecfdf5] hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                      <Sparkles className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0f172a] group-hover:text-emerald-800">
                        আমার যোগ্য চাকরি
                      </div>
                      <div className="text-xs text-[#64748b]">
                        শিক্ষাগত যোগ্যতা দিয়ে খুঁজুন
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/photo-resizer"
                    className="group flex items-center gap-3.5 rounded-xl border border-[#cbd5e1] bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-500 hover:bg-[#eef2ff] hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                      <Wrench className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0f172a] group-hover:text-indigo-800">
                        BG রিমুভ ও ছবি রিসাইজ
                      </div>
                      <div className="text-xs text-[#64748b]">
                        টেলিটক ৩০০×৩০০ ও BG চেঞ্জ
                      </div>
                    </div>
                  </Link>

                  <Link
                    href="/blog"
                    className="group flex items-center gap-3.5 rounded-xl border border-[#cbd5e1] bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-amber-500 hover:bg-[#fffbeb] hover:shadow-md"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 transition-colors group-hover:bg-amber-500 group-hover:text-white">
                      <GraduationCap className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0f172a] group-hover:text-amber-800">
                        প্রস্তুতি ব্লগ
                      </div>
                      <div className="text-xs text-[#64748b]">
                        দৈনিক ক্যারিয়ার ও পরীক্ষার গাইড
                      </div>
                    </div>
                  </Link>
                </div>
              </section>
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
                    {job.images.slice(0, 6).map((imgUrl, idx) => {
                      const ownImgUrl = rewriteToOwnImageProxy(imgUrl);
                      return (
                        <a
                          key={imgUrl}
                          href={ownImgUrl}
                          target="_blank"
                          rel="nofollow noopener noreferrer"
                          className="group aspect-[4/3] overflow-hidden rounded-xl border border-[#e2e8f0] bg-[#f8fafc]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={ownImgUrl}
                            alt={`${job.title} - বিজ্ঞপ্তির ছবি ${idx + 1}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                          />
                        </a>
                      );
                    })}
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
                        <a
                          href={`/jobs/${rel.slug}`}
                          className="line-clamp-2 text-sm font-semibold text-[#1e293b] hover:text-[#1e73be]"
                        >
                          {rel.title}
                        </a>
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
