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
    "bd govt job circular 2026",
    "govt job circular bangladesh 2026",
    "সরকারি চাকরির খবর ২০২৬",
    "আজকের চাকরির খবর ২০২৬",
    "সাপ্তাহিক চাকরির খবর ২০২৬",
    "নিয়োগ বিজ্ঞপ্তি ২০২৬",
    "sorkari chakrir khobor 2026",
    "sarkari chakrir khobor",
    "bd govt jobs 2026",
    "বাংলাদেশ সরকারি চাকরি",
    "বিসিএস সার্কুলার ২০২৬",
    "bcs circular 2026",
    "ব্যাংক চাকরির খবর ২০২৬",
    "bank job circular 2026",
    "পুলিশ নিয়োগ বিজ্ঞপ্তি ২০২৬",
    "defence job circular 2026",
    "এনজিও চাকরি ২০২৬",
    "টেলিটক আবেদন",
    "all jobs teletalk 2026",
    "পরীক্ষার সময়সূচী",
    "প্রবেশপত্র ডাউনলোড",
    "চাকরির ফলাফল ২০২৬",
    "bdgovtchakri",
  ],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-144.png", sizes: "144x144", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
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
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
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
