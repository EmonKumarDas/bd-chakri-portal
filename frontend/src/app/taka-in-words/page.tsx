import type { Metadata } from "next";
import { ToolLandingLayout } from "../../components/ToolLandingLayout";
import { absoluteUrl } from "../../lib/seo";

export const metadata: Metadata = {
  title:
    "টাকা কথায় লেখা কনভার্টার — বাংলা ও ইংরেজি বানান (ব্যাংক ড্রাফট/পে-অর্ডার)",
  description:
    "যেকোনো অঙ্কের টাকা এক ক্লিকে নির্ভুল বাংলা ও ইংরেজি বানানে (Taka in Words) রূপান্তর করুন — ব্যাংক ড্রাফট, পে-অর্ডার, চালান ও চেক লেখার ফ্রি টুল।",
  keywords: [
    "টাকা কথায় লেখা",
    "taka in words bangladesh",
    "number to words bdt",
    "পে অর্ডার কথায় লেখা",
    "ব্যাংক ড্রাফট বানান",
  ],
  alternates: { canonical: absoluteUrl("/taka-in-words") },
};

export default function TakaInWordsPage() {
  return (
    <ToolLandingLayout
      tab="taka"
      path="/taka-in-words"
      breadcrumbName="টাকা কথায় লেখা"
      h1="টাকা কথায় লেখা কনভার্টার (বাংলা ও ইংরেজি)"
      subtitle="ব্যাংক ড্রাফট, পে-অর্ডার, ট্রেজারি চালান বা চেক লেখার জন্য যেকোনো সংখ্যাকে নির্ভুল বাংলা ও ইংরেজি কথায় (Crore / Lakh / Thousand) রূপান্তর করুন।"
      guideTitle="চাকরির ব্যাংক ড্রাফট ও ট্রেজারি চালানে টাকা কথায় লেখার নিয়ম"
      guideParagraphs={[
        "অনেক সরকারি ও বেসরকারি চাকরির আবেদন ফি ব্যাংক ড্রাফট, পে-অর্ডার বা ট্রেজারি চালানের মাধ্যমে জমা দিতে হয়। ব্যাংক ফরম বা চেকে টাকার অঙ্কের পাশাপাশি কথায় নির্ভুলভাবে বাংলা বা ইংরেজি বানান লিখতে হয়—বানানে ভুল হলে ফরম বাতিল হতে পারে।",
        "এই টুলটি বাংলাদেশের প্রচলিত কোটি, লাখ ও হাজার পদ্ধতি অনুসরণ করে তাৎক্ষণিক বাংলা ও ইংরেজি উভয় ভাষায় সঠিক বানান তৈরি করে এবং এক ক্লিকে কপি করার সুবিধা দেয়।",
      ]}
      guideSteps={[
        "ইনপুট বক্সে টাকার পরিমাণ (যেমন: 550 বা 125000) ইংরেজি অঙ্কে লিখুন।",
        "নিচে স্বয়ংক্রিয়ভাবে বাংলা ও ইংরেজি উভয় বানান তৈরি হবে।",
        "প্রয়োজন অনুযায়ী কপি বাটনে ক্লিক করে সরাসরি ফরম বা নথিতে ব্যবহার করুন।",
      ]}
      relatedLinks={[
        { href: "/salary-calculator", label: "সরকারি বেতন হিসাব (গ্রেড ১–২০)" },
        { href: "/teletalk-sms", label: "টেলিটক SMS জেনারেটর" },
        { href: "/age-calculator", label: "সরকারি চাকরির বয়স ক্যালকুলেটর" },
        { href: "/category/bank", label: "চলমান ব্যাংক চাকরি" },
      ]}
    />
  );
}
