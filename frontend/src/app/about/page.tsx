import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "../../components/Navbar";
import { Footer } from "../../components/Footer";
import { absoluteUrl, SITE_NAME } from "../../lib/seo";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে",
  description: `${SITE_NAME} — বাংলাদেশের সরকারি, ব্যাংক, ডিফেন্স, এনজিও ও বেসরকারি চাকরির নির্ভরযোগ্য তথ্য ও ফ্রি জব টুলস প্ল্যাটফর্ম।`,
  alternates: { canonical: absoluteUrl("/about") },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />
      <main className="mx-auto max-w-[900px] px-4 pt-6 sm:px-6">
        <article className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8">
          <h1 className="text-2xl font-bold text-[#0f172a] sm:text-3xl">
            আমাদের সম্পর্কে
          </h1>
          <div className="circular-prose mt-4">
            <p>
              <strong>{SITE_NAME}</strong> বাংলাদেশের চাকরিপ্রার্থীদের জন্য একটি
              নির্ভরযোগ্য, দ্রুত এবং বিজ্ঞাপন-মুক্ত পরিচ্ছন্ন চাকরির তথ্য পোর্টাল।
              আমাদের মূল লক্ষ্য হলো দেশের সকল সরকারি মন্ত্রণালয়, অধিদপ্তর, ব্যাংক,
              ডিফেন্স ও পুলিশ, বিশ্ববিদ্যালয়, এনজিও, ফার্মাসিউটিক্যালস এবং বেসরকারি
              প্রতিষ্ঠানের চলমান নিয়োগ বিজ্ঞপ্তিগুলোকে সহজ ও টাইপ-ভিত্তিক ক্যাটাগরিতে
              উপস্থাপন করা।
            </p>
            <h2>আমরা চাকরিপ্রার্থীদের জন্য কী কী সুবিধা দিই?</h2>
            <ul>
              <li>প্রতি ৩০ মিনিট পর পর স্বয়ংক্রিয়ভাবে হালনাগাদকৃত চলমান নিয়োগ বিজ্ঞপ্তি ও ডেডলাইন কাউন্টডাউন।</li>
              <li>শিক্ষাগত যোগ্যতা (অষ্টম শ্রেণি থেকে স্নাতকোত্তর) অনুযায়ী <Link href="/eligible-jobs">আমার যোগ্য চাকরি</Link> খোঁজার সুবিধা।</li>
              <li>আবেদনের প্রতিটি ধাপ সংরক্ষণের জন্য ফ্রি <Link href="/saved-jobs">চাকরি ট্র্যাকার</Link>।</li>
              <li>বয়স ক্যালকুলেটর, টেলিটক ৩০০×৩০০ ছবি ও ৩০০×৮০ স্বাক্ষর রিসাইজার, পে-স্কেল বেতন হিসাব এবং টেলিটক SMS জেনারেটরসহ <Link href="/tools">ফ্রি জব টুলস</Link>।</li>
              <li>প্রতিদিন প্রকাশিত <Link href="/blog">ক্যারিয়ার ও পরীক্ষার প্রস্তুতি ব্লগ</Link>।</li>
            </ul>
            <p>
              যেকোনো পরামর্শ বা সংশোধনীর জন্য আমাদের <Link href="/contact">যোগাযোগ করুন</Link> পেজে বার্তা পাঠাতে পারেন।
            </p>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
