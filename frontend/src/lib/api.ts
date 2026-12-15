import type {
  DashboardResponse,
  JobDetailResponse,
  JobsListResponse,
  TypesResponse,
} from "./types";
import {
  fetchDashboardFromFirestore,
  fetchJobDetailFromFirestore,
  fetchJobsFromFirestore,
  fetchTypesFromFirestore,
  isFirestoreConfigured,
} from "./firestore";

const SERVER_API_BASE = process.env.RUST_API_URL || "http://127.0.0.1:8080";

function getBaseUrl(): string {
  if (typeof window !== "undefined") {
    return "/api/rust";
  }
  return `${SERVER_API_BASE}/api`;
}

export async function fetchDashboard(): Promise<DashboardResponse> {
  if (isFirestoreConfigured()) {
    try {
      const res = await fetchDashboardFromFirestore();
      if (res.types.length > 0 && res.total_cached > 0) return res;
    } catch (err) {
      console.warn("Firestore dashboard fallback to Rust API:", err);
    }
  }
  const res = await fetch(`${getBaseUrl()}/dashboard`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch dashboard (${res.status})`);
  }
  return res.json();
}

export async function fetchJobTypes(): Promise<TypesResponse> {
  if (isFirestoreConfigured()) {
    try {
      const res = await fetchTypesFromFirestore();
      if (res.data.length > 0) return res;
    } catch (err) {
      console.warn("Firestore types fallback to Rust API:", err);
    }
  }
  const res = await fetch(`${getBaseUrl()}/types`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch job types (${res.status})`);
  }
  return res.json();
}

export interface FetchJobsParams {
  type?: string;
  q?: string;
  edu?: string;
  deadline?: string;
  hot?: boolean;
  online?: boolean;
  page?: number;
  limit?: number;
}

export async function fetchJobs(
  params: FetchJobsParams = {}
): Promise<JobsListResponse> {
  // In the browser, always use same-origin /api/jobs so pagination & filters work
  // instantaneously on all mobile SIM networks without fragile client Firestore WebChannels.
  if (typeof window !== "undefined") {
    const sp = new URLSearchParams();
    if (params.type && params.type !== "all") sp.set("type", params.type);
    if (params.q && params.q.trim()) sp.set("q", params.q.trim());
    if (params.edu && params.edu !== "all") sp.set("edu", params.edu);
    if (params.deadline && params.deadline !== "all") sp.set("deadline", params.deadline);
    if (params.hot) sp.set("hot", "true");
    if (params.online) sp.set("online", "true");
    if (params.page) sp.set("page", String(params.page));
    if (params.limit) sp.set("limit", String(params.limit));

    const qs = sp.toString();
    const res = await fetch(`/api/jobs${qs ? `?${qs}` : ""}`);
    if (res.ok) {
      return res.json();
    }
  }

  if (isFirestoreConfigured()) {
    try {
      const res = await fetchJobsFromFirestore(params);
      if (res.meta.total > 0) return res;
    } catch (err) {
      console.warn("Firestore jobs fallback to Rust API:", err);
    }
  }
  const sp = new URLSearchParams();
  if (params.type && params.type !== "all") sp.set("type", params.type);
  if (params.q && params.q.trim()) sp.set("q", params.q.trim());
  if (params.edu && params.edu !== "all") sp.set("edu", params.edu);
  if (params.deadline && params.deadline !== "all") sp.set("deadline", params.deadline);
  if (params.hot) sp.set("hot", "true");
  if (params.online) sp.set("online", "true");
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));

  const qs = sp.toString();
  const url = `${getBaseUrl()}/jobs${qs ? `?${qs}` : ""}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to fetch jobs (${res.status})`);
  }
  return res.json();
}

export async function fetchJobDetail(
  slug: string
): Promise<JobDetailResponse | null> {
  if (isFirestoreConfigured()) {
    try {
      const res = await fetchJobDetailFromFirestore(slug);
      if (res) return res;
    } catch (err) {
      console.warn("Firestore detail fallback to Rust API:", err);
    }
  }
  const res = await fetch(`${getBaseUrl()}/jobs/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Failed to fetch job detail (${res.status})`);
  }
  return res.json();
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBnDigits(value: number | string): string {
  const str = typeof value === "number" ? value.toLocaleString("en-IN") : value;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatBengaliDate(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat("bn-BD", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return iso.slice(0, 10);
  }
}
