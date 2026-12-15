import type { Metadata } from "next";
import { Hind_Siliguri } from "next/font/google";
import {
  buildWebSiteJsonLd,
  getSiteUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
} from "../lib/seo";
import { InstallAppBanner } from "../components/InstallAppBanner";
import { RouteProgressBar } from "../components/RouteProgressBar";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  variable: "--font-hind-siliguri",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "সরকারি চাকরির খবর ২০২৬",
    "bd govt job circular 2026",
    "বাংলাদেশ সরকারি চাকরি",
    "ব্যাংক চাকরির খবর",
    "পুলিশ নিয়োগ বিজ্ঞপ্তি ২০২৬",
    "এনজিও চাকরি",
    "টেলিটক আবেদন",
    "পরীক্ষার সময়সূচী",
    "চাকরির ফলাফল",
  ],
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": `${siteUrl}/rss.xml`,
    },
  },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    url: siteUrl,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
        },
      }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const webSiteLd = buildWebSiteJsonLd();

  return (
    <html lang="bn" className={hindSiliguri.variable}>
      <body className="min-h-screen bg-[#f7f8f9] text-[#1e293b] antialiased selection:bg-[#1e73be] selection:text-white">
        <RouteProgressBar />
        <InstallAppBanner />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteLd) }}
        />
        {children}
      </body>
    </html>
  );
}
