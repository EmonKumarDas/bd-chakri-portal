import type { Metadata } from "next";
import { ToolLandingLayout } from "../../components/ToolLandingLayout";
import { absoluteUrl } from "../../lib/seo";

export const metadata: Metadata = {
  title:
    "SSC/HSC GPA ও অনার্স CGPA ক্যালকুলেটর ২০২৬ — নির্ভুল গ্রেড পয়েন্ট হিসাব",
  description:
    "এসএসসি, এইচএসসি, ডিপ্লোমা ও অনার্স-মাস্টার্সের জিপিএ (GPA) এবং সিজিপিএ (CGPA) ৫.০০ ও ৪.০০ স্কেলে নির্ভুলভাবে হিসাব করুন সম্পূর্ণ ফ্রিতে।",
  keywords: [
    "gpa calculator bd",
    "cgpa calculator bangladesh",
    "এসএসসি জিপিএ ক্যালকুলেটর",
    "এইচএসসি জিপিএ হিসাব",
    "অনার্স সিজিপিএ ক্যালকুলেটর",
  ],
  alternates: { canonical: absoluteUrl("/gpa-calculator") },
};

export default function GpaCalculatorPage() {
  return (
    <ToolLandingLayout
      tab="gpa"
      path="/gpa-calculator"
      breadcrumbName="GPA ও CGPA ক্যালকুলেটর"
      h1="SSC/HSC GPA ও অনার্স CGPA ক্যালকুলেটর ২০২৬"
      subtitle="বিষয়ভিত্তিক গ্রেড ও ক্রেডিট বসিয়ে এসএসসি/এইচএসসি (৫.০০ স্কেল) অথবা অনার্স/ডিপ্লোমা (৪.০০ স্কেল) GPA ও CGPA নির্ভুলভাবে হিসাব করুন।"
      guideTitle="চাকরির আবেদনে GPA ও CGPA কীভাবে হিসাব করা হয়?"
      guideParagraphs={[
        "বাংলাদেশের সরকারি, ব্যাংক ও বিসিএস পরীক্ষাসহ বিভিন্ন নিয়োগ বিজ্ঞপ্তিতে ন্যূনতম জিপিএ (GPA) বা সিজিপিএ (CGPA) শর্ত উল্লেখ থাকে। সাধারণত এসএসসি ও এইচএসসি পরীক্ষায় ৫.০০ স্কেল এবং স্নাতক/অনার্স ও ডিপ্লোমায় ৪.০০ স্কেলে ফলাফল হিসাব করা হয়।",
        "অনেক সময় শ্রেণি বা বিভাগ (১ম, ২য়, ৩য় শ্রেণি) নির্ধারণে সঠিক সিজিপিএ হিসাব জানা জরুরি হয়। এই ফ্রি টুলটির মাধ্যমে কয়েক সেকেন্ডেই আপনার মোট গ্রেড পয়েন্ট বের করতে পারবেন।",
      ]}
      guideSteps={[
        "আপনার পরীক্ষার ধরন অনুযায়ী স্কেল (৫.০০ বা ৪.০০) নির্বাচন করুন।",
        "প্রতিটি বিষয় বা সেমিস্টারের প্রাপ্ত গ্রেড পয়েন্ট এবং ক্রেডিট/নম্বর বসান।",
        "সাথে সাথেই নির্ভুল মোট GPA বা CGPA ফলাফল দেখতে পারবেন।",
      ]}
      relatedLinks={[
        { href: "/eligible-jobs", label: "যোগ্যতা অনুযায়ী চাকরি খুঁজুন" },
        { href: "/age-calculator", label: "সরকারি চাকরির বয়স ক্যালকুলেটর" },
        { href: "/photo-resizer", label: "টেলিটক ছবি ও স্বাক্ষর রিসাইজার" },
        { href: "/category/government", label: "চলমান সরকারি চাকরি" },
      ]}
    />
  );
}
