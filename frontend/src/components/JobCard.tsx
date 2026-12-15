"use client";

import Image from "next/image";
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
  priority?: boolean;
}

function getDeadlineBadge(daysLeft: number | null) {
  if (daysLeft === null) {
    return {
      text: "আবেদন চলছে",
      cls: "bg-[#ecfdf5] text-[#065f46] border-[#a7f3d0]",
    };
  }
  if (daysLeft < 0) {
    return {
      text: "সময় শেষ",
      cls: "bg-slate-100 text-slate-700 border-slate-300",
    };
  }
  if (daysLeft === 0) {
    return {
      text: "আজ আবেদনের শেষ দিন",
      cls: "bg-red-50 text-red-800 border-red-200",
    };
  }
  if (daysLeft <= 3) {
    return {
      text: `${toBnDigits(daysLeft)} দিন বাকি`,
      cls: "bg-amber-50 text-amber-900 border-amber-300",
    };
  }
  return {
    text: `${toBnDigits(daysLeft)} দিন বাকি`,
    cls: "bg-[#ecfdf5] text-[#065f46] border-[#a7f3d0]",
  };
}

export function JobCard({
  job,
  isSaved,
  onToggleSave,
  priority = false,
}: JobCardProps) {
  const status = getDeadlineBadge(job.days_left);

  return (
    <article className="group relative flex gap-3.5 rounded-[14px] border border-[#e2e8f0] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#93c5fd] hover:shadow-[0_4px_14px_rgba(30,115,190,0.08)] sm:gap-4 sm:p-4">
      {/* Left Organization Logo (WebP/AVIF optimized via next/image) */}
      <Link
        href={`/jobs/${job.slug}`}
        aria-label={job.title}
        className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#e3e9f2] bg-white p-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:h-[72px] sm:w-[72px]"
      >
        {job.image_url ? (
          <Image
            src={job.image_url}
            alt={job.title}
            width={72}
            height={72}
            sizes="72px"
            priority={priority}
            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <Briefcase className="h-7 w-7 text-[#1e73be]" aria-hidden="true" />
        )}
      </Link>

      {/* Main Body */}
      <div className="min-w-0 flex-1">
        {/* Top Badges Row */}
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center rounded-full bg-[#ecfdf5] px-2.5 py-0.5 text-[13px] font-bold text-[#065f46]">
            {job.primary_type_label_bn}
          </span>

          {job.is_hot && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#fdba74] bg-[#fff7ed] px-2 py-0.5 text-[12.5px] font-bold text-[#9a3412]">
              <Flame
                className="h-3.5 w-3.5 fill-orange-600 text-orange-700"
                aria-hidden="true"
              />
              হট জব
            </span>
          )}

          {job.is_new && (
            <span className="inline-flex items-center rounded-full bg-[#fef3c7] px-2 py-0.5 text-[12.5px] font-bold text-[#92400e]">
              নতুন
            </span>
          )}

          {job.is_online_apply && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2 py-0.5 text-[12px] font-semibold text-[#1e40af]">
              <Globe className="h-3 w-3" aria-hidden="true" />
              অনলাইন আবেদন
            </span>
          )}
        </div>

        {/* Job Title */}
        <h3 className="mb-2 text-[18px] font-bold leading-[1.45] text-[#0f172a] sm:text-[19.5px]">
          <Link
            href={`/jobs/${job.slug}`}
            className="transition-colors hover:text-[#155a96]"
          >
            {job.title}
          </Link>
        </h3>

        {/* Structured Facts Row */}
        <div className="mb-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[14px] text-[#334155]">
          {job.vacancy_label && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#155a96]" aria-hidden="true" />
              <strong className="font-semibold text-[#0f172a]">
                {job.vacancy_label}
              </strong>
            </span>
          )}

          {job.education_levels.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <GraduationCap
                className="h-3.5 w-3.5 text-[#065f46]"
                aria-hidden="true"
              />
              <span>{job.education_levels.slice(0, 3).join(", ")}</span>
            </span>
          )}

          {job.deadline_text && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#92400e]" aria-hidden="true" />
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

          <span className="inline-flex items-center gap-1 text-[13.5px] text-[#475569]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {formatBengaliDate(job.published_at)}
          </span>

          <button
            type="button"
            onClick={() => onToggleSave(job)}
            title={isSaved ? "ট্র্যাকার থেকে সরান" : "চাকরি ট্র্যাকারে সেভ করুন"}
            aria-label={
              isSaved ? "ট্র্যাকার থেকে সরান" : "চাকরি ট্র্যাকারে সেভ করুন"
            }
            className={`ml-auto inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
              isSaved
                ? "border-red-300 bg-red-50 text-red-600"
                : "border-[#cbd5e1] bg-[#f8fafc] text-[#475569] hover:border-red-300 hover:bg-red-50 hover:text-red-600"
            }`}
          >
            <Heart
              className={`h-4 w-4 ${isSaved ? "fill-red-600 text-red-600" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );
}
