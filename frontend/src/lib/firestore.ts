import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit as fsLimit,
  orderBy,
  query,
  type Firestore,
} from "firebase/firestore";
import type {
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
const APP_ID =
  process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
  "1:148277129589:web:89b425afbb662c75d9a33c";

export function isFirestoreConfigured(): boolean {
  return Boolean(PROJECT_ID && API_KEY);
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

function getDb(): Firestore {
  if (cachedDb) return cachedDb;
  if (!cachedApp) {
    const existing = getApps();
    cachedApp =
      existing.length > 0
        ? existing[0]
        : initializeApp({
            apiKey: API_KEY,
            authDomain:
              process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
              `${PROJECT_ID}.firebaseapp.com`,
            projectId: PROJECT_ID,
            storageBucket:
              process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
              `${PROJECT_ID}.firebasestorage.app`,
            appId: APP_ID,
          });
  }
  cachedDb = getFirestore(cachedApp);
  return cachedDb;
}

interface StoredJobDoc extends JobSummary {
  content_html?: string;
  images?: string[];
  search_blob?: string;
}

async function loadAllJobsFromFirestore(): Promise<StoredJobDoc[]> {
  const db = getDb();
  const q = query(
    collection(db, "jobs"),
    orderBy("published_at", "desc"),
    fsLimit(250)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as StoredJobDoc);
}

export async function fetchDashboardFromFirestore(): Promise<DashboardResponse> {
  const db = getDb();
  const [metaSnap, allJobs] = await Promise.all([
    getDoc(doc(db, "meta", "dashboard")),
    loadAllJobsFromFirestore(),
  ]);

  const metaData = metaSnap.exists()
    ? (metaSnap.data() as {
        live_stats?: LiveSiteStats;
        types?: JobTypeInfo[];
        total_cached?: number;
      })
    : {};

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
  const db = getDb();
  const snap = await getDoc(doc(db, "meta", "dashboard"));
  const data = snap.exists()
    ? ((snap.data() as { types?: JobTypeInfo[] }).types ?? [])
    : [];
  return { success: true, data };
}

export async function fetchJobsFromFirestore(
  params: FetchJobsParams = {}
): Promise<JobsListResponse> {
  const allJobs = await loadAllJobsFromFirestore();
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
      if (params.deadline === "active" && job.days_left !== null && job.days_left < 0) {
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
        job.search_blob ||
        `${job.title} ${job.summary} ${job.primary_type_label_bn}`.toLowerCase();
      if (!blob.includes(qLower)) return false;
    }
    return true;
  });

  const total = filtered.length;
  const total_pages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const data: JobSummary[] = filtered.slice(start, start + limit).map((j) => ({
    id: j.id,
    slug: j.slug,
    title: j.title,
    summary: j.summary,
    primary_type: j.primary_type,
    primary_type_label_bn: j.primary_type_label_bn,
    primary_type_label_en: j.primary_type_label_en,
    types: j.types,
    is_hot: j.is_hot,
    is_online_apply: j.is_online_apply,
    is_new: j.is_new,
    vacancy_label: j.vacancy_label,
    education_levels: j.education_levels ?? [],
    deadline_text: j.deadline_text,
    days_left: j.days_left,
    image_url: j.image_url,
    published_at: j.published_at,
    updated_at: j.updated_at,
    source_url: j.source_url,
  }));

  return {
    success: true,
    data,
    meta: { total, page, limit, total_pages },
  };
}

export async function fetchJobDetailFromFirestore(
  slug: string
): Promise<JobDetailResponse | null> {
  const db = getDb();
  const snap = await getDoc(doc(db, "jobs", slug));
  if (!snap.exists()) return null;

  const docData = snap.data() as StoredJobDoc;
  const allJobs = await loadAllJobsFromFirestore();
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
