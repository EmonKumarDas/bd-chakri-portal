import type { Metadata } from "next";
import { ToolLandingLayout } from "../../components/ToolLandingLayout";
import { absoluteUrl } from "../../lib/seo";

export const metadata: Metadata = {
  title: "টেলিটক SMS জেনারেটর (১৬২২২) — আবেদন ফি জমার নির্ভুল SMS ফরম্যাট",
  description:
    "সরকারি চাকরির টেলিটক আবেদন ফি জমার ১ম ও ২য় SMS নির্ভুলভাবে তৈরি করুন এবং এক ক্লিকে কপি করে ১৬২২২ নম্বরে পাঠান।",
  keywords: [
    "টেলিটক sms ফরম্যাট",
    "teletalk sms generator 16222",
    "টেলিটক আবেদন ফি জমা",
    "govt job fee sms format",
  ],
  alternates: { canonical: absoluteUrl("/teletalk-sms") },
};

export default function TeletalkSmsPage() {
  return (
    <ToolLandingLayout
      tab="sms"
      path="/teletalk-sms"
      breadcrumbName="টেলিটক SMS জেনারেটর"
      h1="টেলিটক আবেদন ফি জমার SMS জেনারেটর (16222)"
      subtitle="প্রতিষ্ঠানের কীওয়ার্ড, User ID এবং ফিরতি PIN নম্বর বসিয়ে নির্ভুলভাবে ১ম ও ২য় SMS তৈরি করুন ও এক ক্লিকে কপি করুন।"
      guideTitle="টেলিটক প্রিপেইড সিম দিয়ে আবেদন ফি জমার সঠিক নিয়ম"
      guideParagraphs={[
        "টেলিটক ওয়েবসাইটে অনলাইন আবেদন ফরম সফলভাবে সাবমিট করার পর Applicant's Copy-তে একটি User ID পাওয়া যায়। আবেদন ফরম পূরণের ৭২ ঘণ্টার মধ্যে যেকোনো টেলিটক প্রিপেইড মোবাইল নম্বর থেকে ১৬২২২ নম্বরে দুটি SMS পাঠিয়ে পরীক্ষার ফি জমা দিতে হয়।",
        "অনেক সময় স্পেস বা বানানের সামান্য ভুলের কারণে ফি জমা হতে সমস্যা হয়। আমাদের SMS জেনারেটর ব্যবহার করলে নির্ভুল ফরম্যাট কপি করে সরাসরি মেসেজ অপশনে পেস্ট করতে পারবেন।",
      ]}
      guideSteps={[
        "প্রথম ঘরে বিজ্ঞপ্তিতে দেওয়া প্রতিষ্ঠানের কীওয়ার্ড (যেমন: BPDB, BREB, DPE) লিখুন।",
        "দ্বিতীয় ঘরে আপনার Applicant's Copy-তে থাকা User ID লিখে ১ম SMS কপি করে ১৬২২২ নম্বরে পাঠান।",
        "ফিরতি SMS-এ একটি ৮ সংখ্যার PIN নম্বর আসবে। সেই PIN তৃতীয় ঘরে বসিয়ে ২য় SMS কপি করে আবার ১৬২২২ নম্বরে পাঠালেই আবেদন ফি সম্পন্ন হবে।",
      ]}
      relatedLinks={[
        { href: "/photo-resizer", label: "ছবি ও স্বাক্ষর রিসাইজার" },
        { href: "/category/online-apply", label: "চলমান অনলাইন আবেদন" },
        { href: "/notice-board", label: "প্রবেশপত্র ও পরীক্ষার নোটিশ" },
      ]}
    />
  );
}
