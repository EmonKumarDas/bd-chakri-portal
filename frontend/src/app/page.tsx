import { HomePortal } from "../components/HomePortal";
import { fetchDashboard, fetchJobs } from "../lib/api";

export const revalidate = 300;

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
