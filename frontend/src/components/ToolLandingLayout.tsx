import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { JobToolsSuite } from "./JobToolsSuite";
import { absoluteUrl, buildBreadcrumbJsonLd } from "../lib/seo";

type ToolTab = "age" | "photo" | "salary" | "sms" | "gpa" | "taka";

interface ToolLandingLayoutProps {
  tab: ToolTab;
  path: string;
  breadcrumbName: string;
  h1: string;
  subtitle: string;
  guideTitle: string;
  guideParagraphs: string[];
  guideSteps: string[];
  relatedLinks: { href: string; label: string }[];
}

export function ToolLandingLayout({
  tab,
  path,
  breadcrumbName,
  h1,
  subtitle,
  guideTitle,
  guideParagraphs,
  guideSteps,
  relatedLinks,
}: ToolLandingLayoutProps) {
  const breadcrumbLd = buildBreadcrumbJsonLd([
    { name: "হোম", path: "/" },
    { name: "জব টুলস", path: "/tools" },
    { name: breadcrumbName, path },
  ]);

  const webAppLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: h1,
    description: subtitle,
    url: absoluteUrl(path),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All",
    inLanguage: "bn-BD",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "BDT",
    },
  };

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppLd) }}
      />

      <main className="mx-auto max-w-[1050px] px-4 pt-6 sm:px-6">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-2 text-sm text-[#475569]"
        >
          <Link
            href="/tools"
            className="inline-flex items-center gap-1 font-semibold text-[#155a96] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            সব জব টুলস
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#0f172a]">{breadcrumbName}</span>
        </nav>

        <header className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <h1 className="text-2xl font-bold text-[#0f172a] sm:text-3xl">
            {h1}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            {subtitle}
          </p>
        </header>

        <JobToolsSuite initialTab={tab} />

        {/* Rich SEO Bengali Guide Section */}
        <section className="mt-8 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8">
          <h2 className="mb-3 text-xl font-bold text-[#0f172a]">
            {guideTitle}
          </h2>
          <div className="space-y-3 text-[15px] leading-relaxed text-[#334155]">
            {guideParagraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          <h3 className="mt-6 mb-2.5 text-lg font-bold text-[#0f172a]">
            ব্যবহারের ধাপসমূহ
          </h3>
          <ol className="list-decimal space-y-2 pl-5 text-[15px] text-[#334155]">
            {guideSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap gap-2 border-t border-[#e2e8f0] pt-4">
            {relatedLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-3.5 py-2 text-xs font-bold text-[#155a96] hover:border-[#155a96] hover:bg-[#eff6ff]"
              >
                {item.label} →
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
