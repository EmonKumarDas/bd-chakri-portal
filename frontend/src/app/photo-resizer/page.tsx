import type { Metadata } from "next";
import { ToolLandingLayout } from "../../components/ToolLandingLayout";
import { absoluteUrl } from "../../lib/seo";

export const metadata: Metadata = {
  title:
    "ছবির ব্যাকগ্রাউন্ড রিমুভ, BG চেঞ্জ ও টেলিটক (৩০০×৩০০) ফটো রিসাইজার — ফ্রি অনলাইন টুল",
  description:
    "এক ক্লিকে ছবির ব্যাকগ্রাউন্ড রিমুভ ও পরিবর্তন (সাদা/নীল/স্বচ্ছ PNG), টেলিটক ৩০০×৩০০ ছবি, ৩০০×৮০ স্বাক্ষর এবং যেকোনো সাইজ ও কোয়ালিটিতে (JPG/PNG/WebP) ডাউনলোড করুন।",
  keywords: [
    "ছবির ব্যাকগ্রাউন্ড রিমুভ",
    "photo background remover bd",
    "passport photo bg change online",
    "টেলিটক ছবি রিসাইজার",
    "300x300 photo resizer bd",
    "300x80 signature resizer",
    "teletalk photo resize online",
  ],
  alternates: { canonical: absoluteUrl("/photo-resizer") },
};

export default function PhotoResizerPage() {
  return (
    <ToolLandingLayout
      tab="photo"
      path="/photo-resizer"
      breadcrumbName="BG রিমুভার ও ছবি রিসাইজার"
      h1="ছবির ব্যাকগ্রাউন্ড রিমুভার, BG চেঞ্জ ও টেলিটক রিসাইজার"
      subtitle="এক ক্লিকে ছবির ব্যাকগ্রাউন্ড রিমুভ করুন, সাদা/নীল/যেকোনো রঙ বসান এবং টেলিটক (300×300 / 300×80), পাসপোর্ট বা যেকোনো কোয়ালিটিতে (JPG/PNG/WebP) ডাউনলোড করুন। কোনো ছবি সার্ভারে আপলোড হয় না।"
      guideTitle="টেলিটক অনলাইন আবেদনে ছবি ও স্বাক্ষরের সঠিক মাপ"
      guideParagraphs={[
        "বাংলাদেশের প্রায় সকল সরকারি চাকরির আবেদন টেলিটক পোর্টালের মাধ্যমে সম্পন্ন হয়। টেলিটক ফরমে আবেদন জমা দেওয়ার সময় রঙিন ছবির মাপ অবশ্যই দৈর্ঘ্য ৩০০ পিক্সেল × প্রস্থ ৩০০ পিক্সেল (সর্বোচ্চ ১০০ KB) এবং স্বাক্ষরের মাপ দৈর্ঘ্য ৩০০ পিক্সেল × প্রস্থ ৮০ পিক্সেল (সর্বোচ্চ ৬০ KB) JPG ফরম্যাটে হতে হয়।",
        "আমাদের এই টুলটি সম্পূর্ণ আপনার ব্রাউজারের ভেতরেই কাজ করে, তাই আপনার ব্যক্তিগত ছবি ও স্বাক্ষর শতভাগ নিরাপদ থাকে এবং কোনো সার্ভারে সংরক্ষিত হয় না।",
      ]}
      guideSteps={[
        "ছবির জন্য 'ছবি (300 × 300 px)' অথবা স্বাক্ষরের জন্য 'স্বাক্ষর (300 × 80 px)' বাটন নির্বাচন করুন।",
        "আপনার ডিভাইস থেকে পরিষ্কার ছবি বা সাদা কাগজে কালো কলমে করা স্বাক্ষরের ছবি আপলোড করুন।",
        "প্রিভিউ দেখে 'ডাউনলোড JPG' বাটনে ক্লিক করে সরাসরি টেলিটক ফরমে আপলোড করুন।",
      ]}
      relatedLinks={[
        { href: "/teletalk-sms", label: "টেলিটক SMS জেনারেটর" },
        { href: "/age-calculator", label: "বয়স ক্যালকুলেটর" },
        { href: "/category/online-apply", label: "চলমান টেলিটক আবেদন" },
      ]}
    />
  );
}
