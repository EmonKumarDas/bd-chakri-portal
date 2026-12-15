"use client";

import Link from "next/link";
import {
  Briefcase,
  Calendar,
  Clock,
  Flame,
  Globe,
  GraduationCap,
  Heart,
  Users,
} from "lucide-react";
import type { JobSummary } from "../lib/types";
import { formatBengaliDate, toBnDigits } from "../lib/api";

interface JobCardProps {
  job: JobSummary;
  isSaved: boolean;
  onToggleSave: (job: JobSummary) => void;
}

function getDeadlineBadge(daysLeft: number | null) {
  if (daysLeft === null) {
    return {
      text: "আবেদন চলছে",
      cls: "bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]",
    };
  }
  if (daysLeft < 0) {
    return {
      text: "সময় শেষ",
      cls: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }
  if (daysLeft === 0) {
    return {
      text: "আজ আবেদনের শেষ দিন",
      cls: "bg-red-50 text-red-700 border-red-200",
    };
  }
  if (daysLeft <= 3) {
    return {
      text: `${toBnDigits(daysLeft)} দিন বাকি`,
      cls: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    text: `${toBnDigits(daysLeft)} দিন বাকি`,
    cls: "bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]",
  };
}

export function JobCard({ job, isSaved, onToggleSave }: JobCardProps) {
  const status = getDeadlineBadge(job.days_left);

  return (
    <article className="group relative flex gap-3.5 rounded-[14px] border border-[#e2e8f0] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#93c5fd] hover:shadow-[0_4px_14px_rgba(30,115,190,0.08)] sm:gap-4 sm:p-4">
      {/* Left Organization Logo / Thumbnail */}
      <Link
        href={`/jobs/${job.slug}`}
        className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#e3e9f2] bg-white p-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:h-[72px] sm:w-[72px]"
      >
        {job.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={job.image_url}
            alt={job.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <Briefcase className="h-7 w-7 text-[#1e73be]" />
        )}
      </Link>

      {/* Main Body */}
      <div className="min-w-0 flex-1">
        {/* Top Badges Row */}
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[13px] font-bold text-[#047857]">
            {job.primary_type_label_bn}
          </span>

          {job.is_hot && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#fdba74] bg-[#fff7ed] px-2 py-0.5 text-[12.5px] font-bold text-[#9a3412]">
              <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-600" />
              হট জব
            </span>
          )}

          {job.is_new && (
            <span className="inline-flex items-center rounded-full bg-[#fef3c7] px-2 py-0.5 text-[12.5px] font-bold text-[#b45309]">
              নতুন
            </span>
          )}

          {job.is_online_apply && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2 py-0.5 text-[12px] font-semibold text-[#1d4ed8]">
              <Globe className="h-3 w-3" />
              অনলাইন আবেদন
            </span>
          )}
        </div>

        {/* Job Title */}
        <h3 className="mb-2 text-[18px] font-bold leading-[1.45] text-[#0f172a] sm:text-[19.5px]">
          <Link
            href={`/jobs/${job.slug}`}
            className="transition-colors hover:text-[#1e73be]"
          >
            {job.title}
          </Link>
        </h3>

        {/* Structured Facts Row (matching bdgovtjob.net jc-info) */}
        <div className="mb-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[14px] text-[#334155]">
          {job.vacancy_label && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#1e73be]" />
              <strong className="font-semibold text-[#0f172a]">
                {job.vacancy_label}
              </strong>
            </span>
          )}

          {job.education_levels.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-[#047857]" />
              <span>{job.education_levels.slice(0, 3).join(", ")}</span>
            </span>
          )}

          {job.deadline_text && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#b45309]" />
              <span>শেষ তারিখ: {job.deadline_text}</span>
            </span>
          )}
        </div>

        {/* Dashed Footer */}
        <div className="flex flex-wrap items-center gap-2.5 border-t border-dashed border-[#e2e8f0] pt-2.5">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-bold ${status.cls}`}
          >
            {status.text}
          </span>

          <span className="inline-flex items-center gap-1 text-[13.5px] text-[#64748b]">
            <Calendar className="h-3.5 w-3.5" />
            {formatBengaliDate(job.published_at)}
          </span>

          <button
            type="button"
            onClick={() => onToggleSave(job)}
            title={isSaved ? "ট্র্যাকার থেকে সরান" : "চাকরি ট্র্যাকারে সেভ করুন"}
            aria-label={isSaved ? "ট্র্যাকার থেকে সরান" : "চাকরি ট্র্যাকারে সেভ করুন"}
            className={`ml-auto inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
              isSaved
                ? "border-red-200 bg-red-50 text-red-500"
                : "border-[#e2e8f0] bg-[#f8fafc] text-[#64748b] hover:border-red-200 hover:bg-red-50 hover:text-red-500"
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? "fill-red-500 text-red-500" : ""}`} />
          </button>
        </div>
      </div>
    </article>
  );
}
