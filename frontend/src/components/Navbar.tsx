"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Briefcase,
  CheckCircle2,
  Flame,
  Heart,
  Home,
  Menu,
  Wrench,
  X,
} from "lucide-react";
import { toBnDigits } from "../lib/api";

export const TRACKER_STORAGE_KEY = "bdg_tracked_jobs_v1";

export function Navbar({ savedCountOverride }: { savedCountOverride?: number }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    const readCount = () => {
      try {
        const raw = localStorage.getItem(TRACKER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, unknown>;
          setSavedCount(Object.keys(parsed).length);
        } else {
          setSavedCount(0);
        }
      } catch {
        setSavedCount(0);
      }
    };
    readCount();
    window.addEventListener("storage", readCount);
    window.addEventListener("bdg-tracker-updated", readCount);
    return () => {
      window.removeEventListener("storage", readCount);
      window.removeEventListener("bdg-tracker-updated", readCount);
    };
  }, []);

  const displaySaved =
    savedCountOverride !== undefined ? savedCountOverride : savedCount;

  const navItems = [
    { href: "/", label: "হোম", icon: Home },
    { href: "/?hot=true", label: "হট জবস", icon: Flame },
    { href: "/notice-board", label: "নোটিশ বোর্ড", icon: Bell },
    { href: "/eligible-jobs", label: "আমার যোগ্য চাকরি", icon: CheckCircle2 },
    { href: "/tools", label: "জব টুলস", icon: Wrench },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
      <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Site Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e73be] text-white shadow-sm">
            <Briefcase className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-lg font-bold tracking-tight text-[#0f172a]">
              বিডি সরকারি চাকরি
            </span>
            <span className="block text-[11px] font-medium text-[#64748b]">
              সকল সরকারি ও বেসরকারি নিয়োগ বিজ্ঞপ্তি
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href.split("?")[0]) &&
                  item.href !== "/";
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[15px] font-semibold transition-colors ${
                  isActive
                    ? "bg-[#eff6ff] text-[#1e73be]"
                    : "text-[#334155] hover:bg-[#f1f5f9] hover:text-[#1e73be]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions: Tracker Heart + Mobile Menu */}
        <div className="flex items-center gap-2">
          <Link
            href="/saved-jobs"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
              pathname === "/saved-jobs"
                ? "border-red-300 bg-red-50 text-red-700"
                : "border-[#e2e8f0] bg-[#f8fafc] text-[#334155] hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            }`}
          >
            <Heart
              className={`h-4 w-4 ${
                displaySaved > 0 ? "fill-red-500 text-red-500" : ""
              }`}
            />
            <span className="hidden sm:inline">চাকরি ট্র্যাকার</span>
            {displaySaved > 0 && (
              <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                {toBnDigits(displaySaved)}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="মেনু খুলুন"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#334155] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#e2e8f0] bg-white px-4 py-3 lg:hidden">
          <nav className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 text-sm font-semibold text-[#1e293b] hover:border-[#1e73be] hover:text-[#1e73be]"
                >
                  <Icon className="h-4 w-4 text-[#1e73be]" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
