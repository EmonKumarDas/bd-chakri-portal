"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Calendar, Heart, Trash2 } from "lucide-react";
import type { ApplicationStatus, TrackedJob } from "../../lib/types";
import { formatBengaliDate, toBnDigits } from "../../lib/api";
import { Navbar, TRACKER_STORAGE_KEY } from "../../components/Navbar";
import { Footer } from "../../components/Footer";

const STATUS_LABELS: Record<ApplicationStatus, { label: string; cls: string }> = {
  saved: { label: "সেভ করা", cls: "bg-slate-100 text-slate-700" },
  applied: { label: "আবেদন করেছি", cls: "bg-blue-50 text-blue-700" },
  admit: { label: "প্রবেশপত্র পেয়েছি", cls: "bg-amber-50 text-amber-800" },
  exam_done: { label: "পরীক্ষা দিয়েছি", cls: "bg-emerald-50 text-emerald-700" },
};

export default function SavedJobsPage() {
  const [tracked, setTracked] = useState<Record<number, TrackedJob>>({});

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

  const persist = (next: Record<number, TrackedJob>) => {
    setTracked(next);
    try {
      localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("bdg-tracker-updated"));
    } catch {
      // ignore
    }
  };

  const updateStatus = (id: number, status: ApplicationStatus) => {
    const existing = tracked[id];
    if (!existing) return;
    persist({
      ...tracked,
      [id]: { ...existing, status },
    });
  };

  const removeJob = (id: number) => {
    const next = { ...tracked };
    delete next[id];
    persist(next);
  };

  const list = Object.values(tracked).sort((a, b) =>
    b.savedAt.localeCompare(a.savedAt)
  );

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar savedCountOverride={list.length} />

      <main className="mx-auto max-w-[1000px] px-4 pt-6 sm:px-6">
        <div className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-500">
              <Heart className="h-6 w-6 fill-red-500" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0f172a]">
                চাকরি ট্র্যাকার ({toBnDigits(list.length)})
              </h1>
              <p className="text-sm text-[#64748b]">
                পছন্দের সার্কুলার সংরক্ষণ করুন এবং আবেদনের প্রতিটি ধাপ ট্র্যাক করুন।
              </p>
            </div>
          </div>
        </div>

        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white px-6 py-16 text-center">
            <p className="text-base font-bold text-[#0f172a]">
              এখনো কোনো চাকরি সেভ করা হয়নি
            </p>
            <p className="mt-1 text-sm text-[#64748b]">
              হোমপেজ বা সার্কুলার পেজ থেকে হার্ট (❤️) আইকনে ক্লিক করে চাকরি ট্র্যাকারে যোগ করুন।
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-xl bg-[#1e73be] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#155a96]"
            >
              চাকরি দেখুন
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {list.map((entry) => {
              const badge = STATUS_LABELS[entry.status];
              return (
                <div
                  key={entry.job.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                        {entry.job.primary_type_label_bn}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      {entry.job.deadline_text && (
                        <span className="text-xs font-semibold text-amber-700">
                          শেষ তারিখ: {entry.job.deadline_text}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/jobs/${entry.job.slug}`}
                      className="text-lg font-bold text-[#0f172a] hover:text-[#1e73be]"
                    >
                      {entry.job.title}
                    </Link>

                    <div className="mt-1 flex items-center gap-2 text-xs text-[#64748b]">
                      <Calendar className="h-3.5 w-3.5" />
                      প্রকাশিত: {formatBengaliDate(entry.job.published_at)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={entry.status}
                      onChange={(e) =>
                        updateStatus(
                          entry.job.id,
                          e.target.value as ApplicationStatus
                        )
                      }
                      className="rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-3 py-2 text-xs font-bold text-[#1e293b] focus:border-[#1e73be] focus:outline-none"
                    >
                      <option value="saved">সেভ করা</option>
                      <option value="applied">আবেদন করেছি</option>
                      <option value="admit">প্রবেশপত্র পেয়েছি</option>
                      <option value="exam_done">পরীক্ষা দিয়েছি</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => removeJob(entry.job.id)}
                      aria-label="মুছে ফেলুন"
                      className="rounded-xl border border-[#e2e8f0] p-2 text-[#64748b] hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
