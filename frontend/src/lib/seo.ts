import type { BlogDetail, JobDetail, JobSummary, JobTypeInfo } from "./types";
import { rewriteToOwnImageProxy } from "./sanitizeCircularHtml";

export const SITE_NAME = "বিডি সরকারি চাকরি";
export const SITE_TAGLINE =
  "সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি ২০২৬ | BD Govt Job Circular";
export const SITE_DESCRIPTION =
  "বাংলাদেশের আজকের সরকারি চাকরির খবর ২০২৬ (BD Govt Job Circular 2026) — মন্ত্রণালয়, ব্যাংক, ডিফেন্স, পুলিশ, বিসিএস, এনজিও, বিশ্ববিদ্যালয় ও প্রাইভেট চাকরির নিয়োগ বিজ্ঞপ্তি, টেলিটক আবেদন, পরীক্ষার সময়সূচি, প্রবেশপত্র, ফলাফল ও ফ্রি জব টুলস।";

export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  if (envUrl && !envUrl.includes("localhost")) {
    return envUrl.replace(/\/+$/, "");
  }
  return "https://bdgovtchakri.com";
}

export function absoluteUrl(path: string): string {
  const base = getSiteUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

export function buildWebSiteJsonLd() {
  const siteUrl = getSiteUrl();
  const logoUrl = absoluteUrl("/icon-512.png");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: SITE_NAME,
        alternateName: ["BD Govt Chakri", "BD Govt Job Circular 2026", "বিডি জবস"],
        description: SITE_DESCRIPTION,
        inLanguage: "bn-BD",
        publisher: {
          "@id": `${siteUrl}/#organization`,
        },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: SITE_NAME,
        alternateName: ["BD Govt Chakri", "bdgovtchakri.com"],
        url: siteUrl,
        description: SITE_DESCRIPTION,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
          width: 512,
          height: 512,
        },
        areaServed: {
          "@type": "Country",
          name: "Bangladesh",
        },
      },
    ],
  };
}

export function buildJobFaqJsonLd(job: JobDetail, hasDirectApply: boolean) {
  const faqItems: { q: string; a: string }[] = [
    {
      q: `${job.title}-এ আবেদনের শেষ তারিখ কবে?`,
      a: job.deadline_text
        ? `এই নিয়োগ বিজ্ঞপ্তিতে আবেদনের শেষ সময়: ${job.deadline_text}।`
        : "আবেদনের শেষ তারিখ জানতে মূল বিজ্ঞপ্তিটি বিস্তারিত দেখুন।",
    },
    {
      q: `${job.title}-এ শিক্ষাগত যোগ্যতা ও পদসংখ্যা কত?`,
      a: `মোট পদসংখ্যা: ${job.vacancy_label || "বিজ্ঞপ্তি অনুযায়ী"}। শিক্ষাগত যোগ্যতা: ${
        job.education_levels.length > 0
          ? job.education_levels.join(", ")
          : "মূল বিজ্ঞপ্তি দেখুন"
      }।`,
    },
    {
      q: `${job.title}-এ কীভাবে আবেদন করবেন?`,
      a: hasDirectApply
        ? "এই পেজের শিরোনামের নিচে থাকা 'সরাসরি আবেদন করুন' বাটনে ক্লিক করে অফিসিয়াল পোর্টাল থেকে অনলাইনে আবেদন করা যাবে।"
        : "সরাসরি অনলাইন আবেদন লিংক না থাকলে মূল বিজ্ঞপ্তির নির্দেশনা অনুযায়ী ডাকযোগে বা নির্ধারিত মাধ্যমে আবেদন করতে হবে।",
    },
  ];

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

const EDUCATION_CREDENTIAL_MAP: Record<string, string> = {
  এসএসসি: "high school",
  এইচএসসি: "high school",
  ডিপ্লোমা: "associate degree",
  স্নাতক: "bachelor degree",
  স্নাতকোত্তর: "postgraduate degree",
};

interface BdLocationEntry {
  keywords: string[];
  locality: string;
  region: string;
  postalCode: string;
}

const BD_LOCATIONS: BdLocationEntry[] = [
  { keywords: ["গাজীপুর", "gazipur"], locality: "Gazipur", region: "Dhaka Division", postalCode: "1700" },
  { keywords: ["নারায়ণগঞ্জ", "নারায়ণগঞ্জ", "narayanganj"], locality: "Narayanganj", region: "Dhaka Division", postalCode: "1400" },
  { keywords: ["টাঙ্গাইল", "tangail"], locality: "Tangail", region: "Dhaka Division", postalCode: "1900" },
  { keywords: ["ফরিদপুর", "faridpur"], locality: "Faridpur", region: "Dhaka Division", postalCode: "7800" },
  { keywords: ["নরসিংদী", "narsingdi"], locality: "Narsingdi", region: "Dhaka Division", postalCode: "1600" },
  { keywords: ["মুন্সীগঞ্জ", "মুন্সিগঞ্জ", "munshiganj"], locality: "Munshiganj", region: "Dhaka Division", postalCode: "1500" },
  { keywords: ["মানিকগঞ্জ", "manikganj"], locality: "Manikganj", region: "Dhaka Division", postalCode: "1800" },
  { keywords: ["কিশোরগঞ্জ", "kishoreganj"], locality: "Kishoreganj", region: "Dhaka Division", postalCode: "2300" },
  { keywords: ["মাদারীপুর", "madaripur"], locality: "Madaripur", region: "Dhaka Division", postalCode: "7900" },
  { keywords: ["গোপালগঞ্জ", "gopalganj"], locality: "Gopalganj", region: "Dhaka Division", postalCode: "8100" },
  { keywords: ["ঢাকা", "dhaka"], locality: "Dhaka", region: "Dhaka Division", postalCode: "1000" },
  { keywords: ["কুমিল্লা", "cumilla", "comilla"], locality: "Cumilla", region: "Chattogram Division", postalCode: "3500" },
  { keywords: ["কক্সবাজার", "cox's bazar", "coxs bazar"], locality: "Cox's Bazar", region: "Chattogram Division", postalCode: "4700" },
  { keywords: ["নোয়াখালী", "নোয়াখালী", "noakhali"], locality: "Noakhali", region: "Chattogram Division", postalCode: "3800" },
  { keywords: ["রাঙ্গামাটি", "রাঙামাটি", "rangamati"], locality: "Rangamati", region: "Chattogram Division", postalCode: "4500" },
  { keywords: ["বান্দরবান", "bandarban"], locality: "Bandarban", region: "Chattogram Division", postalCode: "4600" },
  { keywords: ["খাগড়াছড়ি", "খাগড়াছড়ি", "khagrachhari"], locality: "Khagrachhari", region: "Chattogram Division", postalCode: "4400" },
  { keywords: ["ফেনী", "feni"], locality: "Feni", region: "Chattogram Division", postalCode: "3900" },
  { keywords: ["ব্রাহ্মণবাড়িয়া", "ব্রাহ্মণবাড়িয়া", "brahmanbaria"], locality: "Brahmanbaria", region: "Chattogram Division", postalCode: "3400" },
  { keywords: ["চাঁদপুর", "chandpur"], locality: "Chandpur", region: "Chattogram Division", postalCode: "3600" },
  { keywords: ["লক্ষ্মীপুর", "lakshmipur"], locality: "Lakshmipur", region: "Chattogram Division", postalCode: "3700" },
  { keywords: ["চট্টগ্রাম", "chattogram", "chittagong"], locality: "Chattogram", region: "Chattogram Division", postalCode: "4000" },
  { keywords: ["বগুড়া", "বগুড়া", "bogura", "bogra"], locality: "Bogura", region: "Rajshahi Division", postalCode: "5800" },
  { keywords: ["পাবনা", "pabna"], locality: "Pabna", region: "Rajshahi Division", postalCode: "6600" },
  { keywords: ["নাটোর", "natore"], locality: "Natore", region: "Rajshahi Division", postalCode: "6400" },
  { keywords: ["সিরাজগঞ্জ", "sirajganj"], locality: "Sirajganj", region: "Rajshahi Division", postalCode: "6700" },
  { keywords: ["নওগাঁ", "naogaon"], locality: "Naogaon", region: "Rajshahi Division", postalCode: "6500" },
  { keywords: ["রাজশাহী", "rajshahi"], locality: "Rajshahi", region: "Rajshahi Division", postalCode: "6000" },
  { keywords: ["যশোর", "jashore", "jessore"], locality: "Jashore", region: "Khulna Division", postalCode: "7400" },
  { keywords: ["কুষ্টিয়া", "কুষ্টিয়া", "kushtia"], locality: "Kushtia", region: "Khulna Division", postalCode: "7000" },
  { keywords: ["সাতক্ষীরা", "satkhira"], locality: "Satkhira", region: "Khulna Division", postalCode: "9400" },
  { keywords: ["বাগেরহাট", "bagerhat"], locality: "Bagerhat", region: "Khulna Division", postalCode: "9300" },
  { keywords: ["খুলনা", "khulna"], locality: "Khulna", region: "Khulna Division", postalCode: "9000" },
  { keywords: ["সুনামগঞ্জ", "sunamganj"], locality: "Sunamganj", region: "Sylhet Division", postalCode: "3000" },
  { keywords: ["মৌলভীবাজার", "moulvibazar"], locality: "Moulvibazar", region: "Sylhet Division", postalCode: "3200" },
  { keywords: ["হবিগঞ্জ", "habiganj"], locality: "Habiganj", region: "Sylhet Division", postalCode: "3300" },
  { keywords: ["সিলেট", "sylhet"], locality: "Sylhet", region: "Sylhet Division", postalCode: "3100" },
  { keywords: ["পটুয়াখালী", "পটুয়াখালী", "patuakhali"], locality: "Patuakhali", region: "Barishal Division", postalCode: "8600" },
  { keywords: ["ভোলা", "bhola"], locality: "Bhola", region: "Barishal Division", postalCode: "8300" },
  { keywords: ["বরিশাল", "barishal", "barisal"], locality: "Barishal", region: "Barishal Division", postalCode: "8200" },
  { keywords: ["দিনাজপুর", "dinajpur"], locality: "Dinajpur", region: "Rangpur Division", postalCode: "5200" },
  { keywords: ["কুড়িগ্রাম", "কুড়িগ্রাম", "kurigram"], locality: "Kurigram", region: "Rangpur Division", postalCode: "5600" },
  { keywords: ["গাইবান্ধা", "gaibandha"], locality: "Gaibandha", region: "Rangpur Division", postalCode: "5700" },
  { keywords: ["নীলফামারী", "nilphamari"], locality: "Nilphamari", region: "Rangpur Division", postalCode: "5300" },
  { keywords: ["রংপুর", "rangpur"], locality: "Rangpur", region: "Rangpur Division", postalCode: "5400" },
  { keywords: ["জামালপুর", "jamalpur"], locality: "Jamalpur", region: "Mymensingh Division", postalCode: "2000" },
  { keywords: ["নেত্রকোণা", "নেত্রকোনা", "netrokona"], locality: "Netrokona", region: "Mymensingh Division", postalCode: "2400" },
  { keywords: ["শেরপুর", "sherpur"], locality: "Sherpur", region: "Mymensingh Division", postalCode: "2100" },
  { keywords: ["ময়মনসিংহ", "ময়মনসিংহ", "mymensingh"], locality: "Mymensingh", region: "Mymensingh Division", postalCode: "2200" },
];

// Official Bangladesh National Pay Scale 2015 (BDT/month: [basic, maxScale])
const BD_PAY_SCALE: Record<number, [number, number]> = {
  1: [78000, 78000],
  2: [66000, 76490],
  3: [56500, 74400],
  4: [50000, 71200],
  5: [43000, 69850],
  6: [35500, 67010],
  7: [29000, 63410],
  8: [23000, 55470],
  9: [22000, 53060],
  10: [16000, 38640],
  11: [12500, 30230],
  12: [11300, 27300],
  13: [11000, 26590],
  14: [10200, 24680],
  15: [9700, 23490],
  16: [9300, 22490],
  17: [9000, 21800],
  18: [8800, 21310],
  19: [8500, 20570],
  20: [8250, 20010],
};

const BN_MONTH_MAP: Record<string, string> = {
  জানুয়ারি: "01",
  জানুয়ারি: "01",
  জানুয়ারী: "01",
  জানুয়ারী: "01",
  ফেব্রুয়ারি: "02",
  ফেব্রুয়ারি: "02",
  ফেব্রুয়ারী: "02",
  ফেব্রুয়ারী: "02",
  মার্চ: "03",
  এপ্রিল: "04",
  মে: "05",
  জুন: "06",
  জুলাই: "07",
  আগস্ট: "08",
  আগষ্ট: "08",
  সেপ্টেম্বর: "09",
  অক্টোবর: "10",
  নভেম্বর: "11",
  ডিসেম্বর: "12",
  january: "01",
  february: "02",
  march: "03",
  april: "04",
  may: "05",
  june: "06",
  july: "07",
  august: "08",
  september: "09",
  october: "10",
  november: "11",
  december: "12",
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

function asciiToBnDigits(input: number | string): string {
  const formatted =
    typeof input === "number" ? input.toLocaleString("en-IN") : String(input);
  return formatted.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function bnToAsciiDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => String(BN_DIGITS.indexOf(ch)));
}

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function truncateText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > maxLen * 0.6 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

export function isExamNoticeOrResult(job: JobDetail): boolean {
  if (job.primary_type === "exam-notice") return true;
  if (
    job.types?.includes("exam-notice") &&
    !job.slug.toLowerCase().includes("job-circular")
  ) {
    return true;
  }
  return /(?:result-notice|exam-notice|written-exam|admit-card|viva-result|seat-plan)/i.test(
    job.slug
  );
}

export function extractOrganizationName(job: JobDetail): string {
  const html = job.content_html || "";

  // 1. Check structured table row for organization name
  const tableMatch = html.match(
    /<tr\b[^>]*>[\s\S]*?<(?:th|td)\b[^>]*>[\s\S]*?(?:প্রতিষ্ঠানের|সংস্থার|বিভাগের)\s*নাম[\s\S]*?<\/(?:th|td)>\s*<td\b[^>]*>([\s\S]*?)<\/td>/i
  );
  if (tableMatch?.[1]) {
    const candidate = stripHtmlTags(tableMatch[1]).replace(/^[:\-–—\s]+/, "").trim();
    if (candidate.length >= 2 && candidate.length <= 90) {
      return candidate;
    }
  }

  // 2. Parse clean organization name from circular title
  const rawTitle = job.title || "";
  const enPartMatch = rawTitle.match(
    /[–—-]\s*([A-Za-z0-9 &.'()-]+?)\s*(?:Job Circular|Result|Exam|Notice|Admit Card)/i
  );
  const enOrg = enPartMatch?.[1]?.trim() || "";

  let bnOrg = rawTitle
    .replace(/^[০-৯0-9,]+\s*(?:টি\s*)?(?:পদে|পদ)\s+/u, "")
    .replace(/^সকল\s+/u, "")
    .replace(
      /\s*(?:এর\s*)?(?:নিয়োগ|নিয়োগ|চাকরির|লিখিত|মৌখিক|MCQ|প্রাথমিক|চূড়ান্ত|চূড়ান্ত)?\s*(?:পরীক্ষার\s*)?(?:বিজ্ঞপ্তি|সার্কুলার|ফলাফল|সময়সূচি|সময়সূচি|প্রবেশপত্র|নোটিশ).*$/iu,
      ""
    )
    .replace(/\s*[–—-]\s*.*$/, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();

  if (bnOrg.length >= 2 && bnOrg.length <= 80) {
    if (
      enOrg &&
      enOrg.length <= 16 &&
      !bnOrg.toLowerCase().includes(enOrg.toLowerCase())
    ) {
      return `${bnOrg} (${enOrg})`;
    }
    return bnOrg;
  }

  if (enOrg.length >= 2 && enOrg.length <= 60) {
    return enOrg;
  }

  return job.primary_type_label_bn || SITE_NAME;
}

function mapEducationRequirements(levels: string[]) {
  const unique = Array.from(
    new Set(
      levels
        .map((level) => EDUCATION_CREDENTIAL_MAP[level.trim()])
        .filter((val): val is string => Boolean(val))
    )
  );
  if (unique.length === 0) return undefined;
  const items = unique.map((credentialCategory) => ({
    "@type": "EducationalOccupationalCredential",
    credentialCategory,
  }));
  return items.length === 1 ? items[0] : items;
}

function extractBdLocation(text: string, orgName: string): {
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  postalCode: string;
  addressCountry: string;
} {
  const lower = text.toLowerCase();
  for (const loc of BD_LOCATIONS) {
    if (loc.keywords.some((kw) => lower.includes(kw))) {
      return {
        streetAddress: `${orgName}, ${loc.locality}`,
        addressLocality: loc.locality,
        addressRegion: loc.region,
        postalCode: loc.postalCode,
        addressCountry: "BD",
      };
    }
  }
  return {
    streetAddress: `${orgName}, Dhaka`,
    addressLocality: "Dhaka",
    addressRegion: "Dhaka Division",
    postalCode: "1000",
    addressCountry: "BD",
  };
}

export function extractBaseSalaryInfo(plainText: string): {
  jsonLd?: {
    "@type": "MonetaryAmount";
    currency: "BDT";
    value: {
      "@type": "QuantitativeValue";
      minValue?: number;
      maxValue?: number;
      value?: number;
      unitText: "MONTH";
    };
  };
  label?: string;
} {
  const normalized = bnToAsciiDigits(plainText).replace(/,/g, "");

  // 1. Explicit Taka/BDT salary range
  const rangePattern =
    /(?:বেতন(?:\s*স্কেল|\s*সীমা|\s*ক্রম)?|salary(?:\s*scale|\s*range)?|pay\s*scale)\s*[:\-–—]?\s*(?:৳|bdt|tk\.?|টাঃ|টাকা)?\s*(\d{4,6})\s*(?:-|–|—|to|থেকে)\s*(?:৳|bdt|tk\.?|টাঃ|টাকা)?\s*(\d{4,6})/i;
  const rangeMatch = normalized.match(rangePattern);
  if (rangeMatch) {
    const min = Number(rangeMatch[1]);
    const max = Number(rangeMatch[2]);
    if (min >= 3000 && max <= 500000 && min <= max) {
      return {
        jsonLd: {
          "@type": "MonetaryAmount",
          currency: "BDT",
          value: {
            "@type": "QuantitativeValue",
            minValue: min,
            maxValue: max,
            unitText: "MONTH",
          },
        },
        label: `${asciiToBnDigits(min)} – ${asciiToBnDigits(max)} টাকা/মাস`,
      };
    }
  }

  // 2. Explicit single monthly salary
  const singlePattern =
    /(?:মাসিক\s*বেতন|বেতন|monthly\s*salary|salary)\s*[:\-–—]?\s*(?:৳|bdt|tk\.?|টাঃ)?\s*(\d{4,6})\s*(?:টাকা|taka|bdt|tk)?/i;
  const singleMatch = normalized.match(singlePattern);
  if (singleMatch) {
    const val = Number(singleMatch[1]);
    if (val >= 3000 && val <= 500000) {
      return {
        jsonLd: {
          "@type": "MonetaryAmount",
          currency: "BDT",
          value: {
            "@type": "QuantitativeValue",
            value: val,
            unitText: "MONTH",
          },
        },
        label: `${asciiToBnDigits(val)} টাকা/মাস`,
      };
    }
  }

  // 3. Official Bangladesh National Pay Scale 2015 grades stated in circular text
  const matchedGrades = new Set<number>();
  const gradeRangeRe =
    /(\d{1,2})\s*(?:তম|ম|য়|য়|st|nd|rd|th)?\s*(?:থেকে|to|-|–|—)\s*(\d{1,2})\s*(?:তম|ম|য়|য়|st|nd|rd|th)?\s*(?:গ্রেড|grade)/gi;
  let m: RegExpExecArray | null;
  while ((m = gradeRangeRe.exec(normalized)) !== null) {
    const g1 = Number(m[1]);
    const g2 = Number(m[2]);
    const lo = Math.min(g1, g2);
    const hi = Math.max(g1, g2);
    if (lo >= 1 && hi <= 20) {
      for (let g = lo; g <= hi; g++) matchedGrades.add(g);
    }
  }

  const gradePrefixRangeRe =
    /(?:গ্রেড|grade)\s*[-–—:]?\s*(\d{1,2})\s*(?:থেকে|to|-|–|—)\s*(?:(?:গ্রেড|grade)\s*[-–—:]?\s*)?(\d{1,2})/gi;
  while ((m = gradePrefixRangeRe.exec(normalized)) !== null) {
    const g1 = Number(m[1]);
    const g2 = Number(m[2]);
    const lo = Math.min(g1, g2);
    const hi = Math.max(g1, g2);
    if (lo >= 1 && hi <= 20) {
      for (let g = lo; g <= hi; g++) matchedGrades.add(g);
    }
  }

  const singleGradeRe =
    /(?:(\d{1,2})\s*(?:তম|ম|য়|য়|st|nd|rd|th)\s*(?:গ্রেড|grade)|(?:গ্রেড|grade)\s*[-–—:]\s*(\d{1,2}))/gi;
  while ((m = singleGradeRe.exec(normalized)) !== null) {
    const g = Number(m[1] || m[2]);
    if (g >= 1 && g <= 20) matchedGrades.add(g);
  }

  if (matchedGrades.size > 0) {
    const gradeNums = Array.from(matchedGrades).sort((a, b) => a - b);
    const minGrade = gradeNums[0]; // highest salary
    const maxGrade = gradeNums[gradeNums.length - 1]; // lowest basic salary
    const minBasic = BD_PAY_SCALE[maxGrade][0];
    const maxScale = BD_PAY_SCALE[minGrade][1];
    const gradeText =
      minGrade === maxGrade
        ? `গ্রেড ${asciiToBnDigits(minGrade)}`
        : `গ্রেড ${asciiToBnDigits(minGrade)}–${asciiToBnDigits(maxGrade)}`;

    return {
      jsonLd: {
        "@type": "MonetaryAmount",
        currency: "BDT",
        value: {
          "@type": "QuantitativeValue",
          minValue: minBasic,
          maxValue: maxScale,
          unitText: "MONTH",
        },
      },
      label: `${gradeText} (${asciiToBnDigits(minBasic)} – ${asciiToBnDigits(maxScale)} টাকা)`,
    };
  }

  return {};
}

function parseBnDeadlineToIso(deadlineText: string | null | undefined): string | null {
  if (!deadlineText) return null;
  const normalized = bnToAsciiDigits(deadlineText).toLowerCase();
  const m = normalized.match(/(\d{1,2})\s+([^\s,]+)\s+(\d{4})/);
  if (!m) return null;
  const dayNum = Number(m[1]);
  const monthStr = BN_MONTH_MAP[m[2].trim()];
  const yearNum = Number(m[3]);
  if (!monthStr || dayNum < 1 || dayNum > 31 || yearNum < 2024 || yearNum > 2035) {
    return null;
  }
  const day = String(dayNum).padStart(2, "0");
  return `${yearNum}-${monthStr}-${day}T23:59:59+06:00`;
}

export function buildNoticeArticleJsonLd(job: JobDetail) {
  const url = absoluteUrl(`/jobs/${job.slug}`);
  const logoUrl = absoluteUrl("/icon-512.png");
  const orgName = extractOrganizationName(job);
  const imageUrl = job.image_url
    ? absoluteUrl(rewriteToOwnImageProxy(job.image_url))
    : absoluteUrl("/og-image.png");

  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: job.title,
    description: job.summary || job.title,
    image: [imageUrl],
    datePublished: job.published_at,
    dateModified: job.updated_at || job.published_at,
    inLanguage: "bn-BD",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: getSiteUrl(),
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: getSiteUrl(),
      logo: {
        "@type": "ImageObject",
        url: logoUrl,
        width: 512,
        height: 512,
      },
    },
    about: {
      "@type": "Organization",
      name: orgName,
    },
  };
}

export function buildJobPostingJsonLd(job: JobDetail) {
  const url = absoluteUrl(`/jobs/${job.slug}`);
  const parsedDeadline = parseBnDeadlineToIso(job.deadline_text);
  const validThrough =
    parsedDeadline ??
    (job.days_left !== null && job.days_left >= 0
      ? `${new Date(Date.now() + job.days_left * 86400_000)
          .toISOString()
          .slice(0, 10)}T23:59:59+06:00`
      : `${new Date(Date.now() + 30 * 86400_000)
          .toISOString()
          .slice(0, 10)}T23:59:59+06:00`);

  const orgName = extractOrganizationName(job);
  const htmlText = job.content_html ? stripHtmlTags(job.content_html) : "";
  const plainText = `${job.title} ${job.summary || ""} ${htmlText}`;
  const address = extractBdLocation(`${job.title} ${job.summary || ""}`, orgName);
  const educationRequirements = mapEducationRequirements(job.education_levels);
  const salaryInfo = extractBaseSalaryInfo(plainText);

  const eduText =
    job.education_levels.length > 0
      ? job.education_levels.join(", ")
      : "বিজ্ঞপ্তি অনুযায়ী";
  const excerptBody = htmlText
    ? truncateText(htmlText, 1400)
    : job.summary || job.title;
  const descriptionHtml = [
    `<p>${escapeHtml(job.summary || job.title)}</p>`,
    `<ul>`,
    `<li><strong>প্রতিষ্ঠান:</strong> ${escapeHtml(orgName)}</li>`,
    `<li><strong>পদসংখ্যা:</strong> ${escapeHtml(job.vacancy_label || "বিজ্ঞপ্তি অনুযায়ী")}</li>`,
    `<li><strong>শিক্ষাগত যোগ্যতা:</strong> ${escapeHtml(eduText)}</li>`,
    ...(salaryInfo.label
      ? [`<li><strong>বেতন স্কেল:</strong> ${escapeHtml(salaryInfo.label)}</li>`]
      : []),
    `<li><strong>আবেদনের শেষ তারিখ:</strong> ${escapeHtml(job.deadline_text || "চলমান")}</li>`,
    `</ul>`,
    `<p>${escapeHtml(excerptBody)}</p>`,
  ].join("");

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: descriptionHtml,
    identifier: {
      "@type": "PropertyValue",
      name: SITE_NAME,
      value: String(job.id),
    },
    datePosted: job.published_at.slice(0, 10),
    validThrough,
    employmentType: "FULL_TIME",
    directApply: job.is_online_apply,
    url,
    hiringOrganization: {
      "@type": "Organization",
      name: orgName,
      ...(job.image_url
        ? { logo: absoluteUrl(rewriteToOwnImageProxy(job.image_url)) }
        : {}),
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        ...address,
      },
    },
    applicantLocationRequirements: {
      "@type": "Country",
      name: "Bangladesh",
    },
    ...(salaryInfo.jsonLd ? { baseSalary: salaryInfo.jsonLd } : {}),
    ...(educationRequirements ? { educationRequirements } : {}),
  };
}

export function buildJobSeoMeta(
  job: JobDetail,
  directApplyHost: string | null
): {
  title: string;
  description: string;
  orgName: string;
  salaryLabel?: string;
  isNotice: boolean;
} {
  const isNotice = isExamNoticeOrResult(job);
  const orgName = extractOrganizationName(job);
  const plainText = `${job.title} ${job.summary || ""} ${
    job.content_html ? stripHtmlTags(job.content_html) : ""
  }`;
  const salaryInfo = extractBaseSalaryInfo(plainText);

  let tag: string;
  if (isNotice) {
    tag = /ফলাফল|result/i.test(job.title)
      ? "[PDF নোটিশ]"
      : "(ফলাফল ও PDF ডাউনলোড)";
  } else if (job.is_online_apply || directApplyHost) {
    tag = "(অনলাইন আবেদন ও PDF)";
  } else {
    tag = "(মূল বিজ্ঞপ্তি PDF)";
  }

  let baseTitle = job.title.replace(/\s+/g, " ").trim();
  const dashSplit = baseTitle.match(/^(.+?)\s+[–—-]\s+([A-Za-z0-9 &.'()-]+?(?:Job Circular|Result|Exam|Notice|Admit Card)[^–—]*)$/i);
  if (dashSplit && !isNotice) {
    const enPart = dashSplit[2].trim();
    const vacPrefix = job.vacancy_label ? `${job.vacancy_label.replace("টি পদ", " পদে")} ` : "";
    const candidate = `${enPart} — ${vacPrefix}নিয়োগ বিজ্ঞপ্তি`;
    if (candidate.length + tag.length + 1 <= 78) {
      baseTitle = candidate;
    } else {
      baseTitle = truncateText(`${enPart} — ${dashSplit[1].trim()}`, 78 - tag.length);
    }
  } else {
    baseTitle = truncateText(baseTitle, 78 - tag.length);
  }
  const title = `${baseTitle} ${tag}`;

  let description: string;
  if (isNotice) {
    description = `${orgName} — ${job.title}। পরীক্ষার সময়সূচি, আসন বিন্যাস, প্রবেশপত্র ডাউনলোড ও অফিসিয়াল ফলাফল PDF দেখুন।`;
  } else {
    const parts: string[] = [
      `${orgName} নিয়োগ বিজ্ঞপ্তি — পদসংখ্যা: ${job.vacancy_label || "একাধিক পদ"}`,
    ];
    if (job.education_levels.length > 0) {
      parts.push(`যোগ্যতা: ${job.education_levels.slice(0, 3).join("/")}`);
    }
    if (salaryInfo.label) {
      parts.push(`বেতন: ${salaryInfo.label}`);
    }
    parts.push(`শেষ তারিখ: ${job.deadline_text || "চলমান"}`);

    const applyCta = directApplyHost
      ? `অফিসিয়াল লিংক (${directApplyHost}) থেকে অনলাইন আবেদন ও মূল PDF বিজ্ঞপ্তি ডাউনলোড করুন।`
      : `আবেদনের নিয়ম ও মূল PDF বিজ্ঞপ্তি ডাউনলোড করুন।`;
    description = `${parts.join(" | ")}। ${applyCta}`;
  }

  return {
    title,
    description: truncateText(description, 165),
    orgName,
    salaryLabel: salaryInfo.label,
    isNotice,
  };
}

export function buildItemListJsonLd(
  name: string,
  jobs: JobSummary[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: jobs.length,
    itemListElement: jobs.slice(0, 20).map((job, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url: absoluteUrl(`/jobs/${job.slug}`),
      name: job.title,
    })),
  };
}

export function buildToolsWebAppJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "চাকরিপ্রার্থীদের ফ্রি জব টুলস",
    url: absoluteUrl("/tools"),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "All",
    inLanguage: "bn-BD",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "BDT",
    },
  };
}

export function buildArticleJsonLd(blog: BlogDetail) {
  const url = absoluteUrl(`/blog/${blog.slug}`);
  const logoUrl = absoluteUrl("/icon-512.png");
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: blog.title,
    description: blog.excerpt,
    image: absoluteUrl("/og-image.png"),
    datePublished: blog.published_at,
    dateModified: blog.updated_at || blog.published_at,
    inLanguage: "bn-BD",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: getSiteUrl(),
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: getSiteUrl(),
      logo: {
        "@type": "ImageObject",
        url: logoUrl,
        width: 512,
        height: 512,
      },
    },
    keywords: blog.tags.join(", "),
  };
}

export const CATEGORY_SEO_META: Record<
  string,
  { title: string; description: string; keywords: string[] }
> = {
  government: {
    title: "সরকারি চাকরির খবর ২০২৬ — সকল সরকারি নিয়োগ বিজ্ঞপ্তি",
    description:
      "বাংলাদেশের সকল মন্ত্রণালয়, অধিদপ্তর, বিসিএস, ডিসি অফিস ও সরকারি প্রতিষ্ঠানের চলমান নিয়োগ বিজ্ঞপ্তি ২০২৬। আবেদন পদ্ধতি, যোগ্যতা ও শেষ তারিখ দেখুন।",
    keywords: [
      "সরকারি চাকরি ২০২৬",
      "সরকারি চাকরি সার্কুলার ২০২৬",
      "আজকের চাকরির খবর ২০২৬",
      "bd govt job circular 2026",
      "govt job circular bangladesh 2026",
      "sorkari chakrir khobor 2026",
      "bcs circular 2026",
      "non cadre job circular 2026",
      "government jobs bangladesh",
    ],
  },
  defence: {
    title: "ডিফেন্স ও পুলিশ নিয়োগ বিজ্ঞপ্তি ২০২৬ — সেনাবাহিনী, নৌবাহিনী, বিজিবি",
    description:
      "বাংলাদেশ পুলিশ, সেনাবাহিনী, নৌবাহিনী, বিমান বাহিনী, বিজিবি ও আনসার বাহিনীর সর্বশেষ নিয়োগ বিজ্ঞপ্তি ২০২৬।",
    keywords: [
      "পুলিশ নিয়োগ ২০২৬",
      "সেনাবাহিনী সার্কুলার ২০২৬",
      "নৌবাহিনী নিয়োগ বিজ্ঞপ্তি",
      "defence job circular bd 2026",
      "bangladesh army job circular 2026",
      "police job circular 2026",
    ],
  },
  bank: {
    title: "ব্যাংক চাকরির খবর ২০২৬ — সরকারি ও বেসরকারি ব্যাংক নিয়োগ বিজ্ঞপ্তি",
    description:
      "বাংলাদেশ ব্যাংক, সোনালী, রূপালী, জনতা, অগ্রণী ও দেশের সকল বেসরকারি ব্যাংকের চলমান নিয়োগ বিজ্ঞপ্তি ২০২৬।",
    keywords: [
      "ব্যাংক চাকরি ২০২৬",
      "ব্যাংক জব সার্কুলার ২০২৬",
      "bank job circular bd 2026",
      "bangladesh bank job circular 2026",
      "sonali bank job circular",
    ],
  },
  education: {
    title: "বিশ্ববিদ্যালয় ও শিক্ষা প্রতিষ্ঠান নিয়োগ বিজ্ঞপ্তি ২০২৬ — শিক্ষক নিয়োগ",
    description:
      "সরকারি-বেসরকারি বিশ্ববিদ্যালয়, কলেজ ও স্কুলের শিক্ষক, প্রভাষক ও কর্মকর্তা-কর্মচারী নিয়োগ বিজ্ঞপ্তি ২০২৬।",
    keywords: [
      "বিশ্ববিদ্যালয় চাকরি ২০২৬",
      "শিক্ষক নিয়োগ ২০২৬",
      "university job circular bd 2026",
      "teacher job circular bangladesh",
    ],
  },
  ngo: {
    title: "এনজিও চাকরির খবর ২০২৬ — ব্র্যাক, আশা, ব্যুরো বাংলাদেশ নিয়োগ",
    description:
      "বাংলাদেশের শীর্ষ জাতীয় ও আন্তর্জাতিক এনজিও (BRAC, ASA, BURO Bangladesh) এর চলমান নিয়োগ বিজ্ঞপ্তি ২০২৬।",
    keywords: [
      "এনজিও চাকরি ২০২৬",
      "এনজিও নিয়োগ বিজ্ঞপ্তি ২০২৬",
      "ngo job circular bd 2026",
      "brac job circular 2026",
      "asa ngo job circular",
    ],
  },
  pharma: {
    title: "ফার্মাসিউটিক্যালস ও মেডিকেল চাকরির খবর ২০২৬",
    description:
      "স্কয়ার, ইনসেপ্টা, বেক্সিমকোসহ দেশের শীর্ষ ওষুধ কোম্পানি ও হাসপাতালের চলমান চাকরির বিজ্ঞপ্তি ২০২৬।",
    keywords: [
      "ফার্মা চাকরি ২০২৬",
      "ওষুধ কোম্পানি নিয়োগ বিজ্ঞপ্তি",
      "pharma job circular bd 2026",
      "medical job bangladesh",
    ],
  },
  private: {
    title: "প্রাইভেট ও কোম্পানি চাকরির খবর ২০২৬ — গ্রুপ অব কোম্পানি নিয়োগ",
    description:
      "বাংলাদেশের শীর্ষ কর্পোরেট প্রতিষ্ঠান, গ্রুপ অব কোম্পানি, গার্মেন্টস ও টেক্সটাইল সেক্টরের চাকরির খবর ২০২৬।",
    keywords: [
      "প্রাইভেট চাকরি ২০২৬",
      "কোম্পানি চাকরির খবর ২০২৬",
      "private job circular bd 2026",
      "company jobs bangladesh",
    ],
  },
  "online-apply": {
    title: "অনলাইন ও টেলিটক আবেদন ২০২৬ — চলমান সরকারি চাকরি",
    description:
      "টেলিটক ও অনলাইনে সরাসরি আবেদনযোগ্য সকল চলমান সরকারি ও বেসরকারি চাকরির বিজ্ঞপ্তি ২০২৬।",
    keywords: [
      "টেলিটক আবেদন ২০২৬",
      "টেলিটক জব সার্কুলার",
      "all jobs teletalk 2026",
      "teletalk govt job circular 2026",
      "online job apply bd",
    ],
  },
  "exam-notice": {
    title: "পরীক্ষার সময়সূচী, প্রবেশপত্র ও ফলাফল ২০২৬ — নোটিশ বোর্ড",
    description:
      "সকল সরকারি ও ব্যাংক চাকরির পরীক্ষার তারিখ, প্রবেশপত্র ডাউনলোড, লিখিত ও মৌখিক পরীক্ষার ফলাফল।",
    keywords: [
      "পরীক্ষার সময়সূচী ২০২৬",
      "চাকরির ফলাফল ২০২৬",
      "প্রবেশপত্র ডাউনলোড",
      "admit card download bd",
      "bd govt job notice 2026",
    ],
  },
};

export function getCategorySeo(typeId: string, typeInfo?: JobTypeInfo) {
  return (
    CATEGORY_SEO_META[typeId] ?? {
      title: `${typeInfo?.label_bn ?? "চাকরি"} নিয়োগ বিজ্ঞপ্তি ২০২৬`,
      description: typeInfo?.description_bn ?? SITE_DESCRIPTION,
      keywords: ["সরকারি চাকরি ২০২৬", "bd jobs"],
    }
  );
}
