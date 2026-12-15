import type { Metadata } from "next";
import { Navbar } from "../../components/Navbar";
import { Footer } from "../../components/Footer";
import { absoluteUrl, SITE_NAME } from "../../lib/seo";

export const metadata: Metadata = {
  title: "প্রাইভেসি পলিসি (Privacy Policy)",
  description: `${SITE_NAME} ব্যবহারকারীদের তথ্যের গোপনীয়তা ও সুরক্ষা নীতিমালা।`,
  alternates: { canonical: absoluteUrl("/privacy-policy") },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar />
      <main className="mx-auto max-w-[900px] px-4 pt-6 sm:px-6">
        <article className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8">
          <h1 className="text-2xl font-bold text-[#0f172a] sm:text-3xl">
            প্রাইভেসি পলিসি (Privacy Policy)
          </h1>
          <div className="circular-prose mt-4">
            <p>
              <strong>{SITE_NAME}</strong>-এ আপনার ব্যক্তিগত তথ্যের গোপনীয়তা আমাদের
              কাছে সর্বোচ্চ অগ্রাধিকার পায়। এই নীতিমালায় আমরা কী তথ্য সংগ্রহ করি এবং
              কীভাবে তা সুরক্ষিত রাখি তা ব্যাখ্যা করা হয়েছে।
            </p>
            <h2>১. ব্যক্তিগত তথ্য সংগ্রহ</h2>
            <p>
              আমাদের ওয়েবসাইটে চাকরির বিজ্ঞপ্তি পড়তে বা ফ্রি জব টুলস ব্যবহার করতে
              কোনো অ্যাকাউন্ট তৈরি বা ব্যক্তিগত তথ্য জমা দেওয়ার প্রয়োজন হয় না।
            </p>
            <h2>২. ছবি ও স্বাক্ষর রিসাইজার সুরক্ষা</h2>
            <p>
              আমাদের টেলিটক ছবি ও স্বাক্ষর রিসাইজার টুলটি সম্পূর্ণ আপনার ব্রাউজারের
              ভেতরে (Client-Side) কাজ করে। আপনার আপলোড করা কোনো ছবি বা স্বাক্ষর
              আমাদের সার্ভারে পাঠানো বা সংরক্ষণ করা হয় না।
            </p>
            <h2>৩. লোকাল স্টোরেজ (চাকরি ট্র্যাকার)</h2>
            <p>
              আপনি যে চাকরিগুলো সেভ বা ট্র্যাক করেন, তা শুধুমাত্র আপনার নিজের ডিভাইসের
              ব্রাউজার <code>localStorage</code>-এ সংরক্ষিত থাকে।
            </p>
            <h2>৪. বহিরাগত লিংক</h2>
            <p>
              আমাদের সাইটে সরকারি আবেদন পোর্টাল ও মূল বিজ্ঞপ্তির লিংক থাকতে পারে।
              তৃতীয় পক্ষের ওয়েবসাইটের প্রাইভেসি নীতির জন্য আমরা দায়ী নই।
            </p>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
