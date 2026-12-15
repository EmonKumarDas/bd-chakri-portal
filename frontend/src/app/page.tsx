import { HomePortal } from "../components/HomePortal";
import { fetchDashboard, fetchJobs } from "../lib/api";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; hot?: string; online?: string }>;
}) {
  const sp = await searchParams;
  const initialType = sp.type || "all";
  const initialHot = sp.hot === "true";
  const initialOnline = sp.online === "true";

  const [dashboard, jobsRes] = await Promise.all([
    fetchDashboard(),
    fetchJobs({
      type: initialType,
      hot: initialHot,
      online: initialOnline,
      page: 1,
      limit: 15,
    }),
  ]);

  return (
    <HomePortal
      dashboard={dashboard}
      initialJobs={jobsRes.data}
      initialMeta={jobsRes.meta}
      initialType={initialType}
      initialHot={initialHot}
      initialOnline={initialOnline}
    />
  );
}
