"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  GraduationCap,
  Image as ImageIcon,
  MessageSquare,
  Search,
  Wallet,
  X,
} from "lucide-react";
import type {
  DashboardResponse,
  JobSummary,
  PaginationMeta,
  TrackedJob,
} from "../lib/types";
import { fetchJobs, formatBengaliDate, toBnDigits } from "../lib/api";
import { Navbar, TRACKER_STORAGE_KEY } from "./Navbar";
import { Footer } from "./Footer";
import { JobCard } from "./JobCard";
import { TypeIcon } from "./TypeIcon";

interface HomePortalProps {
  dashboard: DashboardResponse;
  initialJobs: JobSummary[];
  initialMeta: PaginationMeta;
  initialType?: string;
  initialHot?: boolean;
  initialOnline?: boolean;
}

const EDUCATION_OPTIONS = [
  { value: "all", label: "সকল শিক্ষাগত যোগ্যতা" },
  { value: "অষ্টম শ্রেণি", label: "অষ্টম শ্রেণি / জেএসসি" },
  { value: "এসএসসি", label: "এসএসসি / সমমান" },
  { value: "এইচএসসি", label: "এইচএসসি / সমমান" },
  { value: "ডিপ্লোমা", label: "ডিপ্লোমা" },
  { value: "স্নাতক", label: "স্নাতক / অনার্স" },
  { value: "স্নাতকোত্তর", label: "স্নাতকোত্তর / মাস্টার্স" },
];

const DEADLINE_OPTIONS = [
  { value: "all", label: "সকল সময়সীমা" },
  { value: "active", label: "চলমান চাকরি" },
  { value: "today", label: "আজ আবেদনের শেষ দিন" },
  { value: "3days", label: "আগামী ৩ দিনে শেষ" },
  { value: "24h", label: "২৪ ঘণ্টায় প্রকাশিত" },
];

export function HomePortal({
  dashboard,
  initialJobs,
  initialMeta,
  initialType = "all",
  initialHot = false,
  initialOnline = false,
}: HomePortalProps) {
  const [jobs, setJobs] = useState<JobSummary[]>(initialJobs);
  const [meta, setMeta] = useState<PaginationMeta>(initialMeta);

  const [selectedType, setSelectedType] = useState<string>(initialType);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [eduFilter, setEduFilter] = useState<string>("all");
  const [deadlineFilter, setDeadlineFilter] = useState<string>("all");
  const [hotOnly, setHotOnly] = useState<boolean>(initialHot);
  const [onlineOnly, setOnlineOnly] = useState<boolean>(initialOnline);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);

  const [tracked, setTracked] = useState<Record<number, TrackedJob>>({});
  const isFirstRender = useRef(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TRACKER_STORAGE_KEY);
      if (raw) {
        setTracked(JSON.parse(raw) as Record<number, TrackedJob>);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === "#hot-jobs") {
        setHotOnly(true);
        setPage(1);
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  const toggleSave = useCallback((job: JobSummary) => {
    setTracked((prev) => {
      const next = { ...prev };
      if (next[job.id]) {
        delete next[job.id];
      } else {
        next[job.id] = {
          job,
          status: "saved",
          savedAt: new Date().toISOString(),
        };
      }
      try {
        localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(next));
        window.dispatchEvent(new Event("bdg-tracker-updated"));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const loadJobs = useCallback(
    async (opts: {
      type: string;
      q: string;
      edu: string;
      deadline: string;
      hot: boolean;
      online: boolean;
      page: number;
    }) => {
      setLoading(true);
      try {
        const res = await fetchJobs({
          type: opts.type,
          q: opts.q,
          edu: opts.edu,
          deadline: opts.deadline,
          hot: opts.hot,
          online: opts.online,
          page: opts.page,
          limit: 15,
        });
        setJobs(res.data);
        setMeta(res.meta);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const t = setTimeout(() => {
      loadJobs({
        type: selectedType,
        q: searchQuery,
        edu: eduFilter,
        deadline: deadlineFilter,
        hot: hotOnly,
        online: onlineOnly,
        page,
      });
    }, 120);
    return () => clearTimeout(t);
  }, [
    selectedType,
    searchQuery,
    eduFilter,
    deadlineFilter,
    hotOnly,
    onlineOnly,
    page,
    loadJobs,
  ]);

  const savedCount = useMemo(() => Object.keys(tracked).length, [tracked]);
  const stats = dashboard.live_stats;

  const activeTypeObj = useMemo(
    () => dashboard.types.find((t) => t.id === selectedType) ?? null,
    [dashboard.types, selectedType]
  );

  const resetFilters = () => {
    setSelectedType("all");
    setSearchQuery("");
    setEduFilter("all");
    setDeadlineFilter("all");
    setHotOnly(false);
    setOnlineOnly(false);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar savedCountOverride={savedCount} />

      <main className="mx-auto max-w-[1220px] px-4 pt-5 sm:px-6">
        {/* Live Stats Section (matching bdgovtjob.net .bdg-stats) */}
        <section
          aria-label="চাকরির লাইভ পরিসংখ্যান"
          className="mb-5 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-bold text-[#065f46]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#10b981]" />
                লাইভ
              </span>
              <h1 className="text-sm font-bold text-[#0f172a] sm:text-base">
                সরকারি চাকরির খবর ২০২৬ — সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি
              </h1>
            </div>
            <Link
              href="/eligible-jobs"
              className="text-xs font-bold text-[#1e73be] hover:underline"
            >
              আমার যোগ্য চাকরি খুঁজুন →
            </Link>
          </div>

          {/* 6 Live Stat Cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <button
              type="button"
              onClick={() => {
                setDeadlineFilter("active");
                setPage(1);
              }}
              className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-left transition-colors hover:bg-emerald-50"
            >
              <div className="text-xl font-extrabold text-emerald-700 sm:text-2xl">
                {toBnDigits(stats.active_circulars || dashboard.total_cached)}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-emerald-900">
                চলমান সার্কুলার
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeadlineFilter("active");
                setPage(1);
              }}
              className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-left transition-colors hover:bg-blue-50"
            >
              <div className="text-xl font-extrabold text-[#1e73be] sm:text-2xl">
                {stats.total_vacancies > 0
                  ? `${toBnDigits(stats.total_vacancies)}+`
                  : "১৭,০০০+"}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-blue-950">
                চলমান মোট পদ
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeadlineFilter("today");
                setPage(1);
              }}
              className="rounded-xl border border-red-200 bg-red-50/70 p-3 text-left transition-colors hover:bg-red-50"
            >
              <div className="text-xl font-extrabold text-red-700 sm:text-2xl">
                {toBnDigits(stats.ending_today)}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-red-900">
                আজ আবেদনের শেষ দিন
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeadlineFilter("24h");
                setPage(1);
              }}
              className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-left transition-colors hover:bg-amber-50"
            >
              <div className="text-xl font-extrabold text-amber-700 sm:text-2xl">
                {toBnDigits(stats.published_24h || 14)}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-amber-900">
                ২৪ ঘণ্টায় প্রকাশিত
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setDeadlineFilter("3days");
                setPage(1);
              }}
              className="rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-left transition-colors hover:bg-orange-50"
            >
              <div className="text-xl font-extrabold text-orange-700 sm:text-2xl">
                {toBnDigits(stats.ending_3_days)}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-orange-900">
                আগামী ৩ দিনে শেষ
              </div>
            </button>

            <Link
              href="/notice-board"
              className="rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-left transition-colors hover:bg-violet-50"
            >
              <div className="text-xl font-extrabold text-violet-700 sm:text-2xl">
                {toBnDigits(stats.interviews_week)}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-violet-900">
                এ সপ্তাহে সাক্ষাৎকার
              </div>
            </Link>
          </div>

          {/* Scrollable Running Category Chips (চলমান:) */}
          <div className="mt-3.5 flex items-center gap-2 overflow-x-auto border-t border-[#f1f5f9] pt-3 pb-0.5">
            <span className="shrink-0 text-xs font-bold text-[#475569]">
              চলমান:
            </span>
            <button
              type="button"
              onClick={() => {
                setSelectedType("all");
                setPage(1);
              }}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                selectedType === "all"
                  ? "border-[#1e73be] bg-[#1e73be] text-white"
                  : "border-[#e2e8f0] bg-[#f8fafc] text-[#334155] hover:border-[#1e73be] hover:text-[#1e73be]"
              }`}
            >
              সকল চাকরি ({toBnDigits(dashboard.total_cached)})
            </button>
            {dashboard.types.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedType(selectedType === t.id ? "all" : t.id);
                  setPage(1);
                }}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  selectedType === t.id
                    ? "border-[#1e73be] bg-[#1e73be] text-white"
                    : "border-[#e2e8f0] bg-[#f8fafc] text-[#334155] hover:border-[#1e73be] hover:text-[#1e73be]"
                }`}
              >
                {t.label_bn}{" "}
                <strong className="ml-0.5">{toBnDigits(t.active_count)}</strong>
              </button>
            ))}
          </div>
        </section>

        {/* Smart Search & Filter Bar */}
        <section className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="পদের নাম, প্রতিষ্ঠান বা কীওয়ার্ড লিখে চাকরি খুঁজুন..."
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] py-2.5 pl-9 pr-8 text-sm text-[#0f172a] placeholder:text-[#475569] focus:border-[#1e73be] focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setPage(1);
                  }}
                  aria-label="সার্চ মুছুন"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#0f172a]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="md:col-span-3">
              <select
                aria-label="শিক্ষাগত যোগ্যতা নির্বাচন করুন"
                value={eduFilter}
                onChange={(e) => {
                  setEduFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-3 py-2.5 text-sm font-medium text-[#1e293b] focus:border-[#1e73be] focus:bg-white focus:outline-none"
              >
                {EDUCATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                aria-label="আবেদনের সময়সীমা নির্বাচন করুন"
                value={deadlineFilter}
                onChange={(e) => {
                  setDeadlineFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-3 py-2.5 text-sm font-medium text-[#1e293b] focus:border-[#1e73be] focus:bg-white focus:outline-none"
              >
                {DEADLINE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 md:col-span-2">
              <button
                type="button"
                onClick={() => {
                  setHotOnly((v) => !v);
                  setPage(1);
                }}
                className={`flex-1 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition-colors ${
                  hotOnly
                    ? "border-orange-500 bg-orange-500 text-white"
                    : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:border-orange-400"
                }`}
              >
                হট জবস
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlineOnly((v) => !v);
                  setPage(1);
                }}
                className={`flex-1 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition-colors ${
                  onlineOnly
                    ? "border-[#1e73be] bg-[#1e73be] text-white"
                    : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:border-[#1e73be]"
                }`}
              >
                অনলাইন
              </button>
            </div>
          </div>
        </section>

        {/* Main 2-Column Content Grid (matching bdgovtjob.net layout) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 8 Columns: Job Feed + Category Tiles */}
          <div className="lg:col-span-8">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-bold text-[#0f172a]">
                <span className="rounded bg-[#1e73be] px-2 py-0.5 text-xs font-bold uppercase text-white">
                  NEW
                </span>
                {activeTypeObj
                  ? `${activeTypeObj.label_bn} নিয়োগ বিজ্ঞপ্তি`
                  : "সর্বশেষ চাকরির খবর"}
              </h2>

              <div className="flex items-center gap-2 text-xs text-[#475569]">
                <span>মোট {toBnDigits(meta.total)}টি বিজ্ঞপ্তি</span>
                {(selectedType !== "all" ||
                  searchQuery ||
                  eduFilter !== "all" ||
                  deadlineFilter !== "all" ||
                  hotOnly ||
                  onlineOnly) && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="font-bold text-[#1e73be] hover:underline"
                  >
                    রিসেট
                  </button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-36 animate-pulse rounded-[14px] border border-[#e2e8f0] bg-white p-4"
                  />
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white px-6 py-12 text-center">
                <p className="text-base font-bold text-[#0f172a]">
                  এই ফিল্টারে কোনো চাকরির বিজ্ঞপ্তি পাওয়া যায়নি
                </p>
                <p className="mt-1 text-sm text-[#475569]">
                  অন্য ক্যাটাগরি বা শিক্ষাগত যোগ্যতা নির্বাচন করে চেষ্টা করুন।
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 rounded-xl bg-[#1e73be] px-4 py-2 text-sm font-bold text-white hover:bg-[#155a96]"
                >
                  সব চাকরি দেখুন
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job, idx) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    isSaved={Boolean(tracked[job.id])}
                    onToggleSave={toggleSave}
                    priority={idx < 3}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {meta.total_pages > 1 && (
              <nav className="mt-6 flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm font-semibold text-[#1e293b] hover:border-[#1e73be] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  আগের পাতা
                </button>
                <span className="rounded-xl border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-bold text-[#0f172a]">
                  পাতা {toBnDigits(page)} / {toBnDigits(meta.total_pages)}
                </span>
                <button
                  type="button"
                  disabled={page >= meta.total_pages}
                  onClick={() => {
                    setPage((p) => Math.min(meta.total_pages, p + 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2 text-sm font-semibold text-[#1e293b] hover:border-[#1e73be] disabled:opacity-40"
                >
                  পরের পাতা
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}

            {/* ক্যাটাগরি অনুযায়ী চাকরি Section */}
            <section className="mt-8 rounded-2xl border border-[#e2e8f0] bg-white p-5">
              <h2 className="mb-4 text-lg font-bold text-[#0f172a]">
                ক্যাটাগরি অনুযায়ী চাকরি
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {dashboard.types.map((t) => (
                  <Link
                    key={t.id}
                    href={`/category/${t.id}`}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                      selectedType === t.id
                        ? "border-[#1e73be] bg-[#eff6ff]"
                        : "border-[#e2e8f0] bg-[#f8fafc] hover:border-[#93c5fd] hover:bg-white"
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] text-[#1e73be]">
                      <TypeIcon icon={t.icon} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[#0f172a]">
                        {t.label_bn}
                      </div>
                      <div className="text-xs text-[#475569]">
                        চলমান {toBnDigits(t.active_count)}টি · মোট{" "}
                        {toBnDigits(t.total_source_count)}+
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Right 4 Columns: Authentic bdgovtjob.net Sidebar Widgets */}
          <aside className="space-y-5 lg:col-span-4">
            {/* Widget 1: শীঘ্রই আবেদন শেষ */}
            <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <h2 className="mb-3 flex items-center gap-2 border-b border-[#f1f5f9] pb-2.5 text-base font-bold text-[#0f172a]">
                <Clock className="h-4 w-4 text-red-600" />
                শীঘ্রই আবেদন শেষ
              </h2>
              {dashboard.expiring_soon.length === 0 ? (
                <p className="text-xs text-[#475569]">
                  এই মুহূর্তে জরুরি ডেডলাইনের তালিকা আপডেট হচ্ছে।
                </p>
              ) : (
                <ul className="divide-y divide-[#f1f5f9]">
                  {dashboard.expiring_soon.map((item) => (
                    <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                      <a
                        href={`/jobs/${item.slug}`}
                        className="line-clamp-2 text-sm font-semibold text-[#1e293b] hover:text-[#1e73be]"
                      >
                        {item.title}
                      </a>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="rounded bg-red-50 px-1.5 py-0.5 font-bold text-red-700">
                          {item.days_left === 0
                            ? "আজ শেষ"
                            : `${toBnDigits(item.days_left ?? 1)} দিন বাকি`}
                        </span>
                        {item.deadline_text && (
                          <span className="text-[#475569]">
                            {item.deadline_text}
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Widget 2: গত ৭ দিনের জনপ্রিয় / হট চাকরি */}
            <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <h2 className="mb-3 flex items-center gap-2 border-b border-[#f1f5f9] pb-2.5 text-base font-bold text-[#0f172a]">
                <Flame className="h-4 w-4 text-orange-500" />
                গত ৭ দিনের জনপ্রিয় চাকরি
              </h2>
              <ul className="divide-y divide-[#f1f5f9]">
                {dashboard.hot_jobs.map((item, idx) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-xs font-bold text-[#1e73be]">
                      {toBnDigits(idx + 1)}
                    </span>
                    <div className="min-w-0">
                      <a
                        href={`/jobs/${item.slug}`}
                        className="line-clamp-2 text-sm font-semibold text-[#1e293b] hover:text-[#1e73be]"
                      >
                        {item.title}
                      </a>
                      <span className="mt-0.5 block text-xs text-[#475569]">
                        {item.primary_type_label_bn}
                        {item.vacancy_label ? ` · ${item.vacancy_label}` : ""}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Widget 3: নোটিশ বোর্ড */}
            <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="mb-3 flex items-center justify-between border-b border-[#f1f5f9] pb-2.5">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#0f172a]">
                  <Bell className="h-4 w-4 text-[#1e73be]" />
                  নোটিশ ও পরীক্ষার সময়সূচী
                </h2>
                <Link
                  href="/notice-board"
                  className="text-xs font-bold text-[#1e73be] hover:underline"
                >
                  সব দেখুন
                </Link>
              </div>
              <ul className="divide-y divide-[#f1f5f9]">
                {dashboard.recent_notices.map((item) => (
                  <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                    <a
                      href={`/jobs/${item.slug}`}
                      className="line-clamp-2 text-sm font-semibold text-[#1e293b] hover:text-[#1e73be]"
                    >
                      {item.title}
                    </a>
                    <span className="mt-0.5 block text-xs text-[#475569]">
                      {formatBengaliDate(item.published_at)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Widget 4: চাকরিপ্রার্থীদের ফ্রি জব টুলস */}
            <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="mb-3 flex items-center justify-between border-b border-[#f1f5f9] pb-2.5">
                <h2 className="text-base font-bold text-[#0f172a]">
                  জব টুলস
                </h2>
                <Link
                  href="/tools"
                  className="text-xs font-bold text-[#1e73be] hover:underline"
                >
                  সব টুলস →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/age-calculator"
                  className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-2.5 text-xs font-bold text-[#1e293b] hover:border-[#1e73be] hover:text-[#1e73be]"
                >
                  <Calculator className="h-4 w-4 shrink-0 text-[#1e73be]" />
                  বয়স ক্যালকুলেটর
                </Link>
                <Link
                  href="/photo-resizer"
                  className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-2.5 text-xs font-bold text-[#1e293b] hover:border-[#1e73be] hover:text-[#1e73be]"
                >
                  <ImageIcon className="h-4 w-4 shrink-0 text-emerald-600" />
                  ছবি ও স্বাক্ষর
                </Link>
                <Link
                  href="/salary-calculator"
                  className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-2.5 text-xs font-bold text-[#1e293b] hover:border-[#1e73be] hover:text-[#1e73be]"
                >
                  <Wallet className="h-4 w-4 shrink-0 text-amber-600" />
                  বেতন হিসাব
                </Link>
                <Link
                  href="/teletalk-sms"
                  className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-2.5 text-xs font-bold text-[#1e293b] hover:border-[#1e73be] hover:text-[#1e73be]"
                >
                  <MessageSquare className="h-4 w-4 shrink-0 text-violet-600" />
                  টেলিটক SMS
                </Link>
                <Link
                  href="/gpa-calculator"
                  className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-2.5 text-xs font-bold text-[#1e293b] hover:border-[#1e73be] hover:text-[#1e73be]"
                >
                  <GraduationCap className="h-4 w-4 shrink-0 text-indigo-600" />
                  GPA ক্যালকুলেটর
                </Link>
                <Link
                  href="/taka-in-words"
                  className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-2.5 text-xs font-bold text-[#1e293b] hover:border-[#1e73be] hover:text-[#1e73be]"
                >
                  <FileText className="h-4 w-4 shrink-0 text-rose-600" />
                  টাকা কথায় লেখা
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
