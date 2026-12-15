"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, GraduationCap } from "lucide-react";
import type { JobSummary, TrackedJob } from "../../lib/types";
import { fetchJobs, toBnDigits } from "../../lib/api";
import { Navbar, TRACKER_STORAGE_KEY } from "../../components/Navbar";
import { Footer } from "../../components/Footer";
import { JobCard } from "../../components/JobCard";

const EDU_LEVELS = [
  { id: "অষ্টম শ্রেণি", title: "অষ্টম শ্রেণি / জেএসসি", sub: "অফিস সহায়ক, নিরাপত্তা প্রহরী, ড্রাইভার" },
  { id: "এসএসসি", title: "এসএসসি / সমমান", sub: "পুলিশ কনস্টেবল, সেনাবাহিনী, অফিস সহকারী" },
  { id: "এইচএসসি", title: "এইচএসসি / সমমান", sub: "কম্পিউটার মুদ্রাক্ষরিক, ডাটা এন্ট্রি, ক্লার্ক" },
  { id: "ডিপ্লোমা", title: "ডিপ্লোমা ইঞ্জিনিয়ারিং", sub: "উপ-সহকারী প্রকৌশলী, টেকনিক্যাল পদ" },
  { id: "স্নাতক", title: "স্নাতক / অনার্স / ডিগ্রি", sub: "বিসিএস, ব্যাংক অফিসার, এসআই, ৯ম-১০ম গ্রেড" },
  { id: "স্নাতকোত্তর", title: "স্নাতকোত্তর / মাস্টার্স", sub: "বিশ্ববিদ্যালয় শিক্ষক, সিনিয়র অফিসার, গবেষণা" },
];

export default function EligibleJobsPage() {
  const [selectedEdu, setSelectedEdu] = useState<string>("স্নাতক");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [tracked, setTracked] = useState<Record<number, TrackedJob>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TRACKER_STORAGE_KEY);
      if (raw) setTracked(JSON.parse(raw) as Record<number, TrackedJob>);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchJobs({
      edu: selectedEdu,
      type: selectedType,
      deadline: "active",
      limit: 30,
    })
      .then((res) => {
        if (!active) return;
        setJobs(res.data);
        setTotal(res.meta.total);
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedEdu, selectedType]);

  const toggleSave = (job: JobSummary) => {
    setTracked((prev) => {
      const next = { ...prev };
      if (next[job.id]) {
        delete next[job.id];
      } else {
        next[job.id] = { job, status: "saved", savedAt: new Date().toISOString() };
      }
      localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("bdg-tracker-updated"));
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <Navbar savedCountOverride={Object.keys(tracked).length} />

      <main className="mx-auto max-w-[1050px] px-4 pt-6 sm:px-6">
        <div className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#0f172a]">
                আমার যোগ্য চাকরি
              </h1>
              <p className="text-sm text-[#64748b]">
                আপনার শিক্ষাগত যোগ্যতা নির্বাচন করুন — আপনার জন্য উপযোগী চলমান চাকরিগুলো সাথে সাথেই দেখুন।
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {EDU_LEVELS.map((edu) => (
              <button
                key={edu.id}
                type="button"
                onClick={() => setSelectedEdu(edu.id)}
                className={`rounded-xl border p-3.5 text-left transition-all ${
                  selectedEdu === edu.id
                    ? "border-[#1e73be] bg-[#eff6ff] shadow-sm"
                    : "border-[#e2e8f0] bg-[#f8fafc] hover:border-[#93c5fd] hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#0f172a]">
                  <GraduationCap className="h-4 w-4 text-[#1e73be]" />
                  {edu.title}
                </div>
                <p className="mt-1 text-xs text-[#64748b]">{edu.sub}</p>
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#f1f5f9] pt-4">
            <span className="text-xs font-bold text-[#475569]">সেক্টর:</span>
            {[
              { id: "all", label: "সব সেক্টর" },
              { id: "government", label: "সরকারি" },
              { id: "bank", label: "ব্যাংক" },
              { id: "defence", label: "ডিফেন্স ও পুলিশ" },
              { id: "education", label: "শিক্ষা" },
              { id: "ngo", label: "এনজিও" },
              { id: "private", label: "প্রাইভেট" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedType(s.id)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                  selectedType === s.id
                    ? "border-[#1e73be] bg-[#1e73be] text-white"
                    : "border-[#e2e8f0] bg-white text-[#334155] hover:border-[#1e73be]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0f172a]">
            {selectedEdu} পাসে চলমান যোগ্য চাকরি ({toBnDigits(total)}টি)
          </h2>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-[#e2e8f0] bg-white"
              />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#cbd5e1] bg-white p-12 text-center text-sm text-[#64748b]">
            এই ফিল্টারে কোনো চাকরি পাওয়া যায়নি। অন্য সেক্টর বা যোগ্যতা বেছে নিন।
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                isSaved={Boolean(tracked[job.id])}
                onToggleSave={toggleSave}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
