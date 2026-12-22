import type { Metadata } from "next";
import { Mail, MapPin, ShieldCheck } from "lucide-react";
import { Navbar } from "../../components/Navbar";
import { Footer } from "../../components/Footer";
import { absoluteUrl, SITE_NAME } from "../../lib/seo";

export const metadata: Metadata = {
  title: "যোগাযোগ করুন",
  description: `${SITE_NAME}-এর সাথে যোগাযোগ, বিজ্ঞপ্তি সংশোধন বা পরামর্শের জন্য আমাদের অফিসিয়াল যোগাযোগ মাধ্যম।`,
  alternates: { canonical: absoluteUrl("/contact") },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />
      <main className="mx-auto max-w-[900px] px-4 pt-6 sm:px-6">
        <article className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8">
          <h1 className="text-2xl font-bold text-[#0f172a] sm:text-3xl">
            যোগাযোগ করুন
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            যেকোনো নিয়োগ বিজ্ঞপ্তি সংশোধন, কারিগরি সহায়তা বা পরামর্শের জন্য আমাদের সাথে নিচের মাধ্যমে যোগাযোগ করতে পারেন।
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
              <Mail className="h-5 w-5 text-[#155a96]" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-bold text-[#0f172a]">ইমেইল</h2>
              <p className="mt-1 text-sm">
                <a
                  href="mailto:braveprogr585@gmail.com"
                  className="font-semibold text-[#155a96] hover:underline"
                >
                  braveprogr585@gmail.com
                </a>
              </p>
            </div>

            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
              <MapPin className="h-5 w-5 text-[#065f46]" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-bold text-[#0f172a]">অবস্থান</h2>
              <p className="mt-1 text-sm text-[#334155]">ঢাকা, বাংলাদেশ</p>
            </div>

            <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
              <ShieldCheck className="h-5 w-5 text-amber-700" aria-hidden="true" />
              <h2 className="mt-2 text-sm font-bold text-[#0f172a]">
                দ্রুত রেসপন্স
              </h2>
              <p className="mt-1 text-sm text-[#334155]">
                সাধারণত ২৪–৪৮ ঘণ্টার মধ্যে উত্তর দেওয়া হয়।
              </p>
            </div>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
