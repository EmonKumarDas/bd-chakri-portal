import type {
  BlogDetail,
  BlogSummary,
  DashboardResponse,
  JobDetail,
  JobDetailResponse,
  JobsListResponse,
  JobSummary,
  JobTypeInfo,
  LiveSiteStats,
  TypesResponse,
} from "./types";
import type { FetchJobsParams } from "./api";

const PROJECT_ID =
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "bd-chakri-portal-2026";
const API_KEY =
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
  "AIzaSyC23h6toxdWdUfaslMcL8agsLdFDh3mW6o";

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

export function isFirestoreConfigured(): boolean {
  return Boolean(PROJECT_ID && API_KEY);
}

type FirestoreRawValue =
  | { stringValue: string }
  | { integerValue: string | number }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreRawValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreRawValue> } };

function decodeFirestoreValue(val: FirestoreRawValue | undefined): unknown {
  if (!val || typeof val !== "object") return null;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("nullValue" in val) return null;
  if ("timestampValue" in val) return val.timestampValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map((v) => decodeFirestoreValue(v));
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function decodeFirestoreDocument<T>(docJson: {
  fields?: Record<string, FirestoreRawValue>;
}): T {
  const out: Record<string, unknown> = {};
  const fields = docJson.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out as T;
}

async function fetchFirestoreDoc<T>(
  collectionName: string,
  docId: string
): Promise<T | null> {
  const url = `${FIRESTORE_BASE}/${collectionName}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, {
    next: { revalidate: 300 },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Firestore REST error (${res.status}) for ${collectionName}/${docId}`);
  }
  const json = (await res.json()) as {
    fields?: Record<string, FirestoreRawValue>;
  };
  return decodeFirestoreDocument<T>(json);
}

interface StoredJobDoc extends JobSummary {
  content_html?: string;
  images?: string[];
  search_blob?: string;
}

// Fast 5-minute in-memory TTL cache so repeat requests take <1ms and use 0 extra Firestore reads
const CACHE_TTL_MS = 5 * 60 * 1000;
let indexCache: { data: JobSummary[]; expiresAt: number } | null = null;
let metaCache: {
  data: {
    live_stats?: LiveSiteStats;
    types?: JobTypeInfo[];
    total_cached?: number;
  };
  expiresAt: number;
} | null = null;

async function loadMetaDoc() {
  const now = Date.now();
  if (metaCache && metaCache.expiresAt > now) {
    return metaCache.data;
  }
  const data =
    (await fetchFirestoreDoc<{
      live_stats?: LiveSiteStats;
      types?: JobTypeInfo[];
      total_cached?: number;
    }>("meta", "dashboard")) || {};
  metaCache = { data, expiresAt: now + CACHE_TTL_MS };
  return data;
}

/**
 * Reads ONE single lightweight ~80KB document (`meta/jobs_index`) instead of 162 giant HTML docs (~8MB).
 * Gives a ~50x speedup and saves 99.5% of Firestore read quota!
 */
async function loadJobsIndexFromFirestore(): Promise<JobSummary[]> {
  const now = Date.now();
  if (indexCache && indexCache.expiresAt > now) {
    return indexCache.data;
  }

  const payload = await fetchFirestoreDoc<{ items?: JobSummary[] }>(
    "meta",
    "jobs_index"
  );
  const items = payload && Array.isArray(payload.items) ? payload.items : [];
  if (items.length > 0) {
    indexCache = { data: items, expiresAt: now + CACHE_TTL_MS };
  }
  return items;
}

export async function fetchDashboardFromFirestore(): Promise<DashboardResponse> {
  const [metaData, allJobs] = await Promise.all([
    loadMetaDoc(),
    loadJobsIndexFromFirestore(),
  ]);

  const expiringSoon = allJobs
    .filter((j) => j.days_left !== null && j.days_left >= 0 && j.days_left <= 7)
    .sort((a, b) => (a.days_left ?? 99) - (b.days_left ?? 99))
    .slice(0, 6);

  const hotJobs = allJobs.filter((j) => j.is_hot).slice(0, 6);
  const recentNotices = allJobs
    .filter((j) => j.types?.includes("exam-notice"))
    .slice(0, 6);

  return {
    success: true,
    live_stats: metaData.live_stats ?? {
      active_circulars: allJobs.length,
      active_posts: allJobs.length,
      total_vacancies: 0,
      ending_today: 0,
      published_24h: 0,
      ending_3_days: 0,
      interviews_week: 0,
      category_counts: [],
    },
    types: metaData.types ?? [],
    expiring_soon: expiringSoon,
    hot_jobs: hotJobs,
    recent_notices: recentNotices,
    total_cached: metaData.total_cached ?? allJobs.length,
  };
}

export async function fetchTypesFromFirestore(): Promise<TypesResponse> {
  const metaData = await loadMetaDoc();
  return { success: true, data: metaData.types ?? [] };
}

export async function fetchJobsFromFirestore(
  params: FetchJobsParams = {}
): Promise<JobsListResponse> {
  const allJobs = await loadJobsIndexFromFirestore();
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(100, Math.max(1, params.limit ?? 15));
  const qLower = params.q?.trim().toLowerCase() || "";

  const filtered = allJobs.filter((job) => {
    if (params.type && params.type !== "all") {
      if (!job.types?.includes(params.type)) return false;
    }
    if (params.hot && !job.is_hot) return false;
    if (params.online && !job.is_online_apply) return false;
    if (params.edu && params.edu !== "all") {
      if (!job.education_levels?.includes(params.edu)) return false;
    }
    if (params.deadline && params.deadline !== "all") {
      if (
        params.deadline === "active" &&
        job.days_left !== null &&
        job.days_left < 0
      ) {
        return false;
      }
      if (params.deadline === "today" && job.days_left !== 0) return false;
      if (
        params.deadline === "3days" &&
        (job.days_left === null || job.days_left < 0 || job.days_left > 3)
      ) {
        return false;
      }
      if (params.deadline === "24h" && !job.is_new) return false;
    }
    if (qLower) {
      const blob =
        `${job.title} ${job.summary} ${job.primary_type_label_bn} ${(job.education_levels || []).join(" ")}`.toLowerCase();
      if (!blob.includes(qLower)) return false;
    }
    return true;
  });

  const total = filtered.length;
  const total_pages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const data = filtered.slice(start, start + limit);

  return {
    success: true,
    data,
    meta: { total, page, limit, total_pages },
  };
}

export async function fetchJobDetailFromFirestore(
  slug: string
): Promise<JobDetailResponse | null> {
  const [docData, allJobs] = await Promise.all([
    fetchFirestoreDoc<StoredJobDoc>("jobs", slug),
    loadJobsIndexFromFirestore(),
  ]);
  if (!docData) return null;

  const related = allJobs
    .filter(
      (j) => j.id !== docData.id && j.primary_type === docData.primary_type
    )
    .slice(0, 5);

  const detail: JobDetail = {
    ...docData,
    education_levels: docData.education_levels ?? [],
    content_html: docData.content_html ?? "",
    images: docData.images ?? [],
    related,
  };

  return { success: true, data: detail };
}

let blogsIndexCache: { data: BlogSummary[]; expiresAt: number } | null = null;

export async function fetchBlogsFromFirestore(): Promise<BlogSummary[]> {
  const now = Date.now();
  if (blogsIndexCache && blogsIndexCache.expiresAt > now) {
    return blogsIndexCache.data;
  }
  const payload = await fetchFirestoreDoc<{ items?: BlogSummary[] }>(
    "meta",
    "blogs_index"
  );
  if (payload) {
    const items = Array.isArray(payload.items) ? payload.items : [];
    blogsIndexCache = { data: items, expiresAt: now + CACHE_TTL_MS };
    return items;
  }
  return [];
}

export async function fetchBlogDetailFromFirestore(
  slug: string
): Promise<{ blog: BlogDetail; related: BlogSummary[] } | null> {
  const [blog, allBlogs] = await Promise.all([
    fetchFirestoreDoc<BlogDetail>("meta", `blog_${slug}`),
    fetchBlogsFromFirestore(),
  ]);
  if (!blog) return null;
  const related = allBlogs.filter((b) => b.slug !== slug).slice(0, 5);
  return { blog, related };
}
