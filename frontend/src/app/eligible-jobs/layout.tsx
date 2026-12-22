import type { Metadata } from "next";
import { absoluteUrl } from "../../lib/seo";

export const metadata: Metadata = {
  title: "শিক্ষাগত যোগ্যতা অনুযায়ী চাকরি খুঁজুন ২০২৬ — এসএসসি, এইচএসসি, স্নাতক",
  description:
    "অষ্টম শ্রেণি, এসএসসি, এইচএসসি, ডিপ্লোমা, স্নাতক বা স্নাতকোত্তর যোগ্যতা অনুযায়ী আপনার জন্য চলমান সরকারি, ব্যাংক ও বেসরকারি চাকরির বিজ্ঞপ্তি খুঁজুন।",
  keywords: [
    "এসএসসি পাশে সরকারি চাকরি ২০২৬",
    "এইচএসসি পাশে সরকারি চাকরি ২০২৬",
    "অষ্টম শ্রেণি পাশে চাকরি ২০২৬",
    "ডিপ্লোমা ইঞ্জিনিয়ারিং চাকরি ২০২৬",
    "স্নাতক পাশে সরকারি চাকরি",
    "ssc pass govt job circular 2026",
    "hsc pass govt job circular 2026",
  ],
  alternates: { canonical: absoluteUrl("/eligible-jobs") },
  openGraph: {
    title: "শিক্ষাগত যোগ্যতা অনুযায়ী চাকরি খুঁজুন ২০২৬",
    description:
      "এসএসসি, এইচএসসি, ডিপ্লোমা ও স্নাতক যোগ্যতায় চলমান সরকারি ও বেসরকারি চাকরির বিজ্ঞপ্তি।",
    url: absoluteUrl("/eligible-jobs"),
    type: "website",
    locale: "bn_BD",
  },
};

export default function EligibleJobsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
