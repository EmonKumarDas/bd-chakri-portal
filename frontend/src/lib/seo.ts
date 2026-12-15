import type { BlogDetail, JobDetail, JobSummary, JobTypeInfo } from "./types";

export const SITE_NAME = "বিডি সরকারি চাকরি";
export const SITE_TAGLINE =
  "সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি ২০২৬";
export const SITE_DESCRIPTION =
  "বাংলাদেশের সকল সরকারি, ব্যাংক, ডিফেন্স, এনজিও, বিশ্ববিদ্যালয়, ফার্মাসিউটিক্যালস ও প্রাইভেট চাকরির নিয়োগ বিজ্ঞপ্তি, পরীক্ষার সময়সূচি, ফলাফল এবং ফ্রি জব টুলস।";

export function getSiteUrl(): string {
  const envUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

export function absoluteUrl(path: string): string {
  const base = getSiteUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${cleanPath}`;
}

export function buildWebSiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: "bn-BD",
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
        url: siteUrl,
        description: SITE_DESCRIPTION,
        areaServed: {
          "@type": "Country",
          name: "Bangladesh",
        },
      },
    ],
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

export function buildJobPostingJsonLd(job: JobDetail) {
  const url = absoluteUrl(`/jobs/${job.slug}`);
  const validThrough =
    job.days_left !== null && job.days_left >= 0
      ? new Date(Date.now() + job.days_left * 86400_000)
          .toISOString()
          .slice(0, 10)
      : new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.summary || job.title,
    datePosted: job.published_at.slice(0, 10),
    validThrough,
    employmentType: "FULL_TIME",
    directApply: job.is_online_apply,
    url,
    hiringOrganization: {
      "@type": "Organization",
      name: job.primary_type_label_bn,
      ...(job.image_url ? { logo: job.image_url } : {}),
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressCountry: "BD",
        addressRegion: "Bangladesh",
      },
    },
    ...(job.education_levels.length > 0
      ? {
          educationRequirements: {
            "@type": "EducationalOccupationalCredential",
            credentialCategory: job.education_levels.join(", "),
          },
        }
      : {}),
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
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: blog.title,
    description: blog.excerpt,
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
      "বাংলাদেশের সকল মন্ত্রণালয়, অধিদপ্তর, ডিসি অফিস ও সরকারি প্রতিষ্ঠানের চলমান নিয়োগ বিজ্ঞপ্তি ২০২৬। আবেদন পদ্ধতি, যোগ্যতা ও শেষ তারিখ দেখুন।",
    keywords: ["সরকারি চাকরি ২০২৬", "bd govt job circular", "government jobs bangladesh"],
  },
  defence: {
    title: "ডিফেন্স ও পুলিশ নিয়োগ বিজ্ঞপ্তি ২০২৬ — সেনাবাহিনী, নৌবাহিনী, বিজিবি",
    description:
      "বাংলাদেশ পুলিশ, সেনাবাহিনী, নৌবাহিনী, বিমান বাহিনী, বিজিবি ও আনসার বাহিনীর সর্বশেষ নিয়োগ বিজ্ঞপ্তি ২০২৬।",
    keywords: ["পুলিশ নিয়োগ ২০২৬", "সেনাবাহিনী সার্কুলার", "defence job circular bd"],
  },
  bank: {
    title: "ব্যাংক চাকরির খবর ২০২৬ — সরকারি ও বেসরকারি ব্যাংক নিয়োগ বিজ্ঞপ্তি",
    description:
      "বাংলাদেশ ব্যাংক, সোনালী, রূপালী, জনতা, অগ্রণী ও দেশের সকল বেসরকারি ব্যাংকের চলমান নিয়োগ বিজ্ঞপ্তি ২০২৬।",
    keywords: ["ব্যাংক চাকরি ২০২৬", "bank job circular bd", "bangladesh bank job"],
  },
  education: {
    title: "বিশ্ববিদ্যালয় ও শিক্ষা প্রতিষ্ঠান নিয়োগ বিজ্ঞপ্তি ২০২৬ — শিক্ষক নিয়োগ",
    description:
      "সরকারি-বেসরকারি বিশ্ববিদ্যালয়, কলেজ ও স্কুলের শিক্ষক, প্রভাষক ও কর্মকর্তা-কর্মচারী নিয়োগ বিজ্ঞপ্তি ২০২৬।",
    keywords: ["বিশ্ববিদ্যালয় চাকরি", "শিক্ষক নিয়োগ ২০২৬", "university job circular bd"],
  },
  ngo: {
    title: "এনজিও চাকরির খবর ২০২৬ — ব্র্যাক, আশা, ব্যুরো বাংলাদেশ নিয়োগ",
    description:
      "বাংলাদেশের শীর্ষ জাতীয় ও আন্তর্জাতিক এনজিও (BRAC, ASA, BURO Bangladesh) এর চলমান নিয়োগ বিজ্ঞপ্তি ২০২৬।",
    keywords: ["এনজিও চাকরি ২০২৬", "ngo job circular bd", "brac job circular"],
  },
  pharma: {
    title: "ফার্মাসিউটিক্যালস ও মেডিকেল চাকরির খবর ২০২৬",
    description:
      "স্কয়ার, ইনসেপ্টা, বেক্সিমকোসহ দেশের শীর্ষ ওষুধ কোম্পানি ও হাসপাতালের চলমান চাকরির বিজ্ঞপ্তি ২০২৬।",
    keywords: ["ফার্মা চাকরি", "pharma job circular bd", "medical job bangladesh"],
  },
  private: {
    title: "প্রাইভেট ও কোম্পানি চাকরির খবর ২০২৬ — গ্রুপ অব কোম্পানি নিয়োগ",
    description:
      "বাংলাদেশের শীর্ষ কর্পোরেট প্রতিষ্ঠান, গ্রুপ অব কোম্পানি, গার্মেন্টস ও টেক্সটাইল সেক্টরের চাকরির খবর ২০২৬।",
    keywords: ["প্রাইভেট চাকরি ২০২৬", "private job circular bd", "company jobs bangladesh"],
  },
  "online-apply": {
    title: "অনলাইন ও টেলিটক আবেদন ২০২৬ — চলমান সরকারি চাকরি",
    description:
      "টেলিটক ও অনলাইনে সরাসরি আবেদনযোগ্য সকল চলমান সরকারি ও বেসরকারি চাকরির বিজ্ঞপ্তি ২০২৬।",
    keywords: ["টেলিটক আবেদন", "teletalk job circular", "online job apply bd"],
  },
  "exam-notice": {
    title: "পরীক্ষার সময়সূচী, প্রবেশপত্র ও ফলাফল ২০২৬ — নোটিশ বোর্ড",
    description:
      "সকল সরকারি ও ব্যাংক চাকরির পরীক্ষার তারিখ, প্রবেশপত্র ডাউনলোড, লিখিত ও মৌখিক পরীক্ষার ফলাফল।",
    keywords: ["পরীক্ষার সময়সূচী", "চাকরির ফলাফল", "admit card download bd"],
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
