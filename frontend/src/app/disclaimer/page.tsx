import type { Metadata } from "next";
import { Navbar } from "../../components/Navbar";
import { Footer } from "../../components/Footer";
import { absoluteUrl, SITE_NAME } from "../../lib/seo";

export const metadata: Metadata = {
  title: "ডিসক্লেইমার (Disclaimer)",
  description: `${SITE_NAME}-এ প্রকাশিত চাকরির বিজ্ঞপ্তি, তথ্যসূত্র ও দায়বদ্ধতা সংক্রান্ত ডিসক্লেইমার।`,
  alternates: { canonical: absoluteUrl("/disclaimer") },
};

export default function DisclaimerPage() {
  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />
      <main className="mx-auto max-w-[900px] px-4 pt-6 sm:px-6">
        <article className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8">
          <h1 className="text-2xl font-bold text-[#0f172a] sm:text-3xl">
            ডিসক্লেইমার (Disclaimer)
          </h1>
          <div className="circular-prose mt-4">
            <p>
              <strong>{SITE_NAME}</strong> কোনো সরকারি সংস্থা বা নিয়োগকারী প্রতিষ্ঠান
              নয়। এটি একটি স্বাধীন চাকরির তথ্য ও ক্যারিয়ার সহায়তা পোর্টাল।
            </p>
            <h2>তথ্যের নির্ভুলতা ও যাচাই</h2>
            <p>
              আমরা বিভিন্ন জাতীয় দৈনিক পত্রিকা, অফিসিয়াল ওয়েবসাইট এবং নির্ভরযোগ্য
              তথ্যসূত্র (যেমন bdgovtjob.net) থেকে নিয়োগ বিজ্ঞপ্তি সংগ্রহ করে সহজভাবে
              উপস্থাপন করি। যেকোনো চাকরিতে আবেদন করার আগে অবশ্যই সংশ্লিষ্ট প্রতিষ্ঠানের
              অফিসিয়াল ওয়েবসাইট ও মূল বিজ্ঞপ্তি যাচাই করে নেওয়ার অনুরোধ রইল।
            </p>
            <h2>আর্থিক লেনদেন সতর্কতা</h2>
            <p>
              সরকারি ও বৈধ বেসরকারি চাকরির আবেদন ফি শুধুমাত্র নির্ধারিত সরকারি
              চ্যানেল (যেমন টেলিটক ১৬২২২ বা ব্যাংক ড্রাফট) মাধ্যমে পরিশোধ করুন।
              ব্যক্তিগত কোনো নম্বরে টাকা লেনদেন থেকে বিরত থাকুন।
            </p>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
