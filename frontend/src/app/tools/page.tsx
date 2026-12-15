import type { Metadata } from "next";
import { Wrench } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { Footer } from "../../components/Footer";
import { JobToolsSuite } from "../../components/JobToolsSuite";
import { absoluteUrl, buildToolsWebAppJsonLd } from "../../lib/seo";

type ToolTab = "age" | "photo" | "salary" | "sms" | "gpa" | "taka";
const VALID_TABS: ToolTab[] = ["age", "photo", "salary", "sms", "gpa", "taka"];

export const metadata: Metadata = {
  title: "চাকরিপ্রার্থীদের ফ্রি জব টুলস — বয়স ক্যালকুলেটর, ছবি রিসাইজার, বেতন হিসাব",
  description:
    "বয়স ক্যালকুলেটর, টেলিটক ৩০০×৩০০ ছবি ও ৩০০×৮০ স্বাক্ষর রিসাইজার, জাতীয় পে-স্কেল বেতন হিসাব, টেলিটক SMS জেনারেটর, GPA ক্যালকুলেটর ও টাকা কথায় লেখা।",
  alternates: { canonical: absoluteUrl("/tools") },
};

export default async function ToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  const initialTab: ToolTab = VALID_TABS.includes(sp.tab as ToolTab)
    ? (sp.tab as ToolTab)
    : "age";

  const webAppLd = buildToolsWebAppJsonLd();

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppLd) }}
      />

      <main className="mx-auto max-w-[1050px] px-4 pt-6 sm:px-6">
        <div className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eff6ff] text-[#1e73be]">
              <Wrench className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0f172a]">
                চাকরিপ্রার্থীদের প্রয়োজনীয় ফ্রি টুলস
              </h1>
              <p className="text-sm text-[#64748b]">
                বয়স হিসাব, টেলিটক ছবি ও স্বাক্ষর রিসাইজার, পে-স্কেল বেতন হিসাব, টেলিটক SMS জেনারেটর এবং আরও অনেক কিছু।
              </p>
            </div>
          </div>
        </div>

        <JobToolsSuite initialTab={initialTab} />
      </main>

      <Footer />
    </div>
  );
}
