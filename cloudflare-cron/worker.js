/**
 * Cloudflare Exact-Time Cron Scheduler for বিডি সরকারি চাকরি (BD Chakri Portal)
 *
 * Fires reliably on the exact scheduled minute (unlike GitHub Actions free-tier crons
 * which frequently delay or drop top-of-the-hour jobs) and dispatches GitHub Actions
 * workflows via official GitHub workflow_dispatch API.
 *
 * Schedule (UTC -> BST = UTC+6):
 *   - YouTube Shorts (6x daily): 02:00 (8 AM), 05:00 (11 AM), 08:00 (2 PM),
 *                                11:00 (5 PM), 14:00 (8 PM), 16:00 (10 PM) BST
 *   - SEO Career Blogs (3x daily): 03:00 (9 AM), 08:30 (2:30 PM), 14:30 (8:30 PM) BST
 *   - Job Circular Sync (every 2h): 00:15, 02:15, 04:15, ... UTC
 */

const REPO = "EmonKumarDas/bd-chakri-portal";

async function dispatchWorkflow(env, workflowFile) {
  const url = `https://api.github.com/repos/${REPO}/actions/workflows/${workflowFile}/dispatches`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "bd-chakri-cloudflare-scheduler",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ref: "main" }),
  });
  console.log(`Dispatched ${workflowFile} -> HTTP ${res.status}`);
  return res.status;
}

export default {
  async scheduled(event, env, ctx) {
    const cron = event.cron;
    console.log(`Cron triggered: ${cron} at ${new Date().toISOString()}`);

    if (cron === "0 2,5,8,11,14,16 * * *") {
      ctx.waitUntil(dispatchWorkflow(env, "auto-youtube-shorts.yml"));
    } else if (cron === "30 3,8,14 * * *") {
      ctx.waitUntil(dispatchWorkflow(env, "auto-blog.yml"));
    } else if (cron === "15 */2 * * *") {
      ctx.waitUntil(dispatchWorkflow(env, "auto-sync.yml"));
    }
  },

  async fetch() {
    return new Response("BD Chakri Portal Exact-Time Cron Scheduler is active.", {
      headers: { "Content-Type": "text/plain" },
    });
  },
};
