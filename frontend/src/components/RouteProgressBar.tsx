"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

function ProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  // Trigger progress bar on internal link clicks
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("http") ||
        href.startsWith("mailto:") ||
        anchor.target === "_blank"
      ) {
        return;
      }
      if (href === pathname) return;
      setVisible(true);
      setProgress(35);
      setTimeout(() => setProgress((p) => (p < 82 ? 82 : p)), 180);
    };

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [pathname]);

  // Complete progress bar when route finishes changing
  useEffect(() => {
    if (!visible) return;
    setProgress(100);
    const t = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  if (!visible) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 right-0 top-0 z-[100] h-[3px] bg-transparent"
      >
        <div
          className="h-full bg-gradient-to-r from-[#1e73be] via-[#38bdf8] to-[#059669] shadow-[0_0_8px_rgba(30,115,190,0.6)] transition-all duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 right-5 z-[100] flex items-center gap-2.5 rounded-full border border-[#cbd5e1] bg-white/95 px-4 py-2 text-xs font-bold text-[#1e73be] shadow-lg backdrop-blur-xs"
      >
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#1e73be]/25 border-t-[#1e73be]" />
        লোড হচ্ছে...
      </div>
    </>
  );
}

export function RouteProgressBar() {
  return (
    <Suspense fallback={null}>
      <ProgressBarInner />
    </Suspense>
  );
}
