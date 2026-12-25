import type { Metadata } from "next";
import { HomePortal } from "../components/HomePortal";
import { fetchDashboard, fetchJobs, toBnDigits } from "../lib/api";
import {
  absoluteUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
} from "../lib/seo";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const canonical = absoluteUrl("/");
  try {
    const dashboard = await fetchDashboard();
    const active =
      dashboard.live_stats?.active_circulars || dashboard.total_cached || 0;
    const vacancies = dashboard.live_stats?.total_vacancies || 0;

    if (active > 0) {
      const vacLabel =
        vacancies > 0 ? `${toBnDigits(vacancies)}+ পদে ` : "";
      return {
        title: {
          absolute: `${SITE_NAME} — আজকের ${toBnDigits(active)}টি চলমান সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি ২০২৬`,
        },
        description: `বাংলাদেশে আজকের ${toBnDigits(active)}টি চলমান সার্কুলারে ${vacLabel}আবেদন চলছে। মন্ত্রণালয়, ব্যাংক, ডিফেন্স, এনজিও ও বিশ্ববিদ্যালয় চাকরির PDF, অনলাইন আবেদন ও ফ্রি জব টুলস।`,
        alternates: { canonical },
        openGraph: {
          type: "website",
          locale: "bn_BD",
          url: canonical,
          siteName: SITE_NAME,
          title: `${SITE_NAME} — ${toBnDigits(active)}টি চলমান নিয়োগ বিজ্ঞপ্তি ২০২৬`,
          description: `বাংলাদেশে আজকের ${toBnDigits(active)}টি চলমান সার্কুলারে ${vacLabel}আবেদন চলছে — সরকারি, ব্যাংক, ডিফেন্স, এনজিও ও প্রাইভেট চাকরি।`,
          images: [
            {
              url: "/og-image.png",
              width: 1200,
              height: 630,
              alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
            },
          ],
        },
      };
    }
  } catch {
    // Fallback to static homepage metadata
  }

  return {
    title: {
      absolute: `${SITE_NAME} — ${SITE_TAGLINE}`,
    },
    description: SITE_DESCRIPTION,
    alternates: { canonical },
  };
}

export default async function HomePage() {
  const [dashboard, jobsRes] = await Promise.all([
    fetchDashboard(),
    fetchJobs({
      type: "all",
      page: 1,
      limit: 15,
    }),
  ]);

  return (
    <HomePortal
      dashboard={dashboard}
      initialJobs={jobsRes.data}
      initialMeta={jobsRes.meta}
    />
  );
}
