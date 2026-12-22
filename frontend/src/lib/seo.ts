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

const BD_LOCATIONS: { keywords: string[]; locality: string; region: string }[] = [
  { keywords: ["ঢাকা", "dhaka"], locality: "Dhaka", region: "Dhaka Division" },
  {
    keywords: ["চট্টগ্রাম", "chattogram", "chittagong"],
    locality: "Chattogram",
    region: "Chattogram Division",
  },
  {
    keywords: ["রাজশাহী", "rajshahi"],
    locality: "Rajshahi",
    region: "Rajshahi Division",
  },
  { keywords: ["খুলনা", "khulna"], locality: "Khulna", region: "Khulna Division" },
  { keywords: ["সিলেট", "sylhet"], locality: "Sylhet", region: "Sylhet Division" },
  {
    keywords: ["বরিশাল", "barishal", "barisal"],
    locality: "Barishal",
    region: "Barishal Division",
  },
  {
    keywords: ["রংপুর", "rangpur"],
    locality: "Rangpur",
    region: "Rangpur Division",
  },
  {
    keywords: ["ময়মনসিংহ", "ময়মনসিংহ", "mymensingh"],
    locality: "Mymensingh",
    region: "Mymensingh Division",
  },
];

function bnToAsciiDigits(input: string): string {
  const bn = "০১২৩৪৫৬৭৮৯";
  return input.replace(/[০-৯]/g, (ch) => String(bn.indexOf(ch)));
}

function stripHtmlTags(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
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

function extractBdLocation(text: string): {
  addressCountry: string;
  addressLocality?: string;
  addressRegion?: string;
} {
  const lower = text.toLowerCase();
  for (const loc of BD_LOCATIONS) {
    if (loc.keywords.some((kw) => lower.includes(kw))) {
      return {
        addressCountry: "BD",
        addressLocality: loc.locality,
        addressRegion: loc.region,
      };
    }
  }
  return { addressCountry: "BD" };
}

function extractBaseSalary(text: string) {
  const normalized = bnToAsciiDigits(text).replace(/,/g, "");
  const rangePattern =
    /(?:বেতন(?:\s*স্কেল|\s*সীমা)?|salary(?:\s*scale|\s*range)?|pay\s*scale)\s*[:\-–]?\s*(?:৳|bdt|tk\.?)?\s*(\d{4,6})\s*(?:-|–|—|to|থেকে)\s*(?:৳|bdt|tk\.?)?\s*(\d{4,6})/i;
  const rangeMatch = normalized.match(rangePattern);
  if (rangeMatch) {
    const min = Number(rangeMatch[1]);
    const max = Number(rangeMatch[2]);
    if (min >= 3000 && max <= 500000 && min <= max) {
      return {
        "@type": "MonetaryAmount",
        currency: "BDT",
        value: {
          "@type": "QuantitativeValue",
          minValue: min,
          maxValue: max,
          unitText: "MONTH",
        },
      };
    }
  }

  const singlePattern =
    /(?:মাসিক\s*বেতন|বেতন|monthly\s*salary|salary)\s*[:\-–]?\s*(?:৳|bdt|tk\.?)?\s*(\d{4,6})\s*(?:টাকা|taka|bdt|tk)?/i;
  const singleMatch = normalized.match(singlePattern);
  if (singleMatch) {
    const val = Number(singleMatch[1]);
    if (val >= 3000 && val <= 500000) {
      return {
        "@type": "MonetaryAmount",
        currency: "BDT",
        value: {
          "@type": "QuantitativeValue",
          value: val,
          unitText: "MONTH",
        },
      };
    }
  }
  return undefined;
}

export function buildJobPostingJsonLd(job: JobDetail) {
  const url = absoluteUrl(`/jobs/${job.slug}`);
  const validThrough =
    job.days_left !== null && job.days_left >= 0
      ? new Date(Date.now() + job.days_left * 86400_000)
          .toISOString()
          .slice(0, 10)
      : new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);

  const plainText = `${job.title} ${job.summary || ""} ${
    job.content_html ? stripHtmlTags(job.content_html) : ""
  }`;
  const address = extractBdLocation(`${job.title} ${job.summary || ""}`);
  const educationRequirements = mapEducationRequirements(job.education_levels);
  const baseSalary = extractBaseSalary(plainText);

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.summary || job.title,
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
      name: job.primary_type_label_bn,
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
    ...(baseSalary ? { baseSalary } : {}),
    ...(educationRequirements ? { educationRequirements } : {}),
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
