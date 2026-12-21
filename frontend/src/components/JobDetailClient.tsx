"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Heart, Printer } from "lucide-react";
import type { JobSummary, TrackedJob } from "../lib/types";
import { TRACKER_STORAGE_KEY } from "./Navbar";

export function JobDetailActions({ job }: { job: JobSummary }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TRACKER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<number, TrackedJob>;
        setSaved(Boolean(parsed[job.id]));
      }
    } catch {
      // ignore
    }
  }, [job.id]);

  const toggleSave = () => {
    try {
      const raw = localStorage.getItem(TRACKER_STORAGE_KEY);
      const parsed: Record<number, TrackedJob> = raw ? JSON.parse(raw) : {};
      if (parsed[job.id]) {
        delete parsed[job.id];
        setSaved(false);
      } else {
        parsed[job.id] = {
          job,
          status: "saved",
          savedAt: new Date().toISOString(),
        };
        setSaved(true);
      }
      localStorage.setItem(TRACKER_STORAGE_KEY, JSON.stringify(parsed));
      window.dispatchEvent(new Event("bdg-tracker-updated"));
    } catch {
      // ignore
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const hasSafeExternalSource =
    Boolean(job.source_url) && !/bdgovtjob\.net/i.test(job.source_url);

  return (
    <div className="space-y-2.5">
      {hasSafeExternalSource ? (
        <a
          href={job.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1e73be] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#155a96]"
        >
          মূল বিজ্ঞপ্তি দেখুন
          <ExternalLink className="h-4 w-4" />
        </a>
      ) : (
        <a
          href="#circular-content"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1e73be] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#155a96]"
        >
          সম্পূর্ণ বিজ্ঞপ্তি পড়ুন ↓
        </a>
      )}

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={toggleSave}
          className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
            saved
              ? "border-red-300 bg-red-50 text-red-600"
              : "border-[#cbd5e1] bg-[#f8fafc] text-[#334155] hover:border-red-300 hover:text-red-600"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${saved ? "fill-red-500 text-red-500" : ""}`} />
          {saved ? "সেভড" : "ট্র্যাক"}
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-3 py-2 text-xs font-bold text-[#334155] transition-colors hover:border-[#1e73be] hover:text-[#1e73be]"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          {copied ? "কপিড" : "লিংক"}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] px-3 py-2 text-xs font-bold text-[#334155] transition-colors hover:border-[#1e73be] hover:text-[#1e73be]"
        >
          <Printer className="h-3.5 w-3.5" />
          প্রিন্ট
        </button>
      </div>
    </div>
  );
}
