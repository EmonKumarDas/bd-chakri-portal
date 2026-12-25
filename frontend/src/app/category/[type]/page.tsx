import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Flame, Globe, Users } from "lucide-react";
import {
  fetchJobs,
  fetchJobTypes,
  formatBengaliDate,
  toBnDigits,
} from "../../../lib/api";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  getCategorySeo,
} from "../../../lib/seo";
import { Navbar } from "../../../components/Navbar";
import { Footer } from "../../../components/Footer";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const typesRes = await fetchJobTypes();
  const typeInfo = typesRes.data.find((t) => t.id === type);
  const seo = getCategorySeo(type, typeInfo);
  const canonical = absoluteUrl(`/category/${type}`);
  const activeCount = typeInfo?.active_count || 0;
  const countPrefix =
    activeCount > 0 ? `${toBnDigits(activeCount)}টি চলমান ` : "";
  const fullTitle = activeCount > 0
    ? `${seo.title} — ${toBnDigits(activeCount)}টি চলমান সার্কুলার`
    : seo.title;
  const rawDesc = `${countPrefix}${typeInfo?.label_bn ?? "চাকরি"} নিয়োগ বিজ্ঞপ্তি ২০২৬। ${seo.description} শিক্ষাগত যোগ্যতা, শেষ তারিখ, অনলাইন আবেদন ও মূল PDF ডাউনলোড করুন।`.replace(/\s+/g, " ").trim();
  const fullDesc = rawDesc.length <= 165
    ? rawDesc
    : `${rawDesc.slice(0, 164).slice(0, Math.max(100, rawDesc.slice(0, 164).lastIndexOf(" "))).trim()}…`;

  return {
    title: { absolute: fullTitle },
    description: fullDesc,
    keywords: seo.keywords,
    alternates: { canonical },
    openGraph: {
      title: fullTitle,
      description: fullDesc,
      url: canonical,
      type: "website",
      locale: "bn_BD",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: fullDesc,
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const [typesRes, jobsRes] = await Promise.all([
    fetchJobTypes(),
    fetchJobs({ type, page: 1, limit: 30 }),
  ]);

  const typeInfo = typesRes.data.find((t) => t.id === type);
  if (!typeInfo) {
    notFound();
  }

  const seo = getCategorySeo(type, typeInfo);
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "হোম", path: "/" },
    { name: typeInfo.label_bn, path: `/category/${type}` },
  ]);
  const itemListLd = buildItemListJsonLd(seo.title, jobsRes.data);

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }}
      />

      <main className="mx-auto max-w-[1050px] px-4 pt-6 sm:px-6">
        <div className="mb-4 flex items-center gap-2 text-sm text-[#64748b]">
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-semibold text-[#1e73be] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            হোম
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#0f172a]">
            {typeInfo.label_bn}
          </span>
        </div>

        <header className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <h1 className="text-2xl font-bold text-[#0f172a] sm:text-3xl">
            {seo.title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {seo.description}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-[#ecfdf5] px-3 py-1 font-bold text-[#047857]">
              চলমান {toBnDigits(typeInfo.active_count)}টি সার্কুলার
            </span>
            <span className="rounded-full bg-[#eff6ff] px-3 py-1 font-bold text-[#1e73be]">
              পাওয়া গেছে {toBnDigits(jobsRes.meta.total)}টি বিজ্ঞপ্তি
            </span>
          </div>
        </header>

        <div className="space-y-3">
          {jobsRes.data.map((job) => (
            <article
              key={job.id}
              className="rounded-[14px] border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-[#93c5fd]"
            >
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                  {job.primary_type_label_bn}
                </span>
                {job.is_hot && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#fdba74] bg-[#fff7ed] px-2 py-0.5 text-xs font-bold text-[#9a3412]">
                    <Flame className="h-3 w-3 fill-orange-500 text-orange-600" />
                    হট জব
                  </span>
                )}
                {job.is_online_apply && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2 py-0.5 text-xs font-semibold text-[#1d4ed8]">
                    <Globe className="h-3 w-3" />
                    অনলাইন আবেদন
                  </span>
                )}
              </div>

              <h2 className="text-lg font-bold text-[#0f172a]">
                <a
                  href={`/jobs/${job.slug}`}
                  className="hover:text-[#1e73be]"
                >
                  {job.title}
                </a>
              </h2>

              {job.summary && (
                <p className="mt-1.5 line-clamp-2 text-sm text-[#475569]">
                  {job.summary}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-dashed border-[#e2e8f0] pt-2.5 text-xs text-[#475569]">
                {job.vacancy_label && (
                  <span className="inline-flex items-center gap-1 font-bold text-[#0f172a]">
                    <Users className="h-3.5 w-3.5 text-[#1e73be]" />
                    {job.vacancy_label}
                  </span>
                )}
                {job.deadline_text && (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                    <Clock className="h-3.5 w-3.5" />
                    শেষ তারিখ: {job.deadline_text}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-[#64748b]">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatBengaliDate(job.published_at)}
                </span>
              </div>
            </article>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
