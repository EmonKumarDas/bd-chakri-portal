"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    // Register PWA Service Worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    // Detect if already running as installed app
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Boolean((window.navigator as any).standalone);
    if (standalone) {
      setIsStandalone(true);
      return;
    }

    try {
      if (sessionStorage.getItem("bdg_pwa_banner_dismissed") === "1") {
        setDismissed(true);
      }
    } catch {
      // ignore storage errors
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsStandalone(true);
      }
      setDeferredPrompt(null);
    } else {
      setShowGuideModal(true);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("bdg_pwa_banner_dismissed", "1");
    } catch {
      // ignore
    }
  };

  if (isStandalone || dismissed) return null;

  return (
    <>
      <div className="bg-gradient-to-r from-[#006A4E] via-[#047857] to-[#1e73be] text-white">
        <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 sm:text-sm">
          <div className="flex min-w-0 items-center gap-2">
            <Smartphone className="h-4 w-4 shrink-0 text-emerald-200" />
            <span className="truncate font-semibold">
              সরকারি চাকরি মোবাইল অ্যাপ ইনস্টল করুন — দ্রুত সার্কুলার ও নোটিফিকেশন পান
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-xs font-extrabold text-[#006A4E] shadow-sm transition-colors hover:bg-emerald-50"
            >
              <Download className="h-3.5 w-3.5" />
              অ্যাপ ডাউনলোড
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="ব্যানার বন্ধ করুন"
              className="rounded-md p-1 text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icon-192.png"
                  alt="অ্যাপ আইকন"
                  width={44}
                  height={44}
                  className="h-11 w-11 rounded-xl border border-[#e2e8f0]"
                />
                <div>
                  <h3 className="text-base font-extrabold text-[#0f172a]">
                    সরকারি চাকরি অ্যাপ ইনস্টল করুন
                  </h3>
                  <p className="text-xs text-[#64748b]">
                    প্লে-স্টোর ছাড়াই ১ ক্লিকে ফোনে অ্যাপ হিসেবে ব্যবহার করুন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="বন্ধ করুন"
                className="rounded-lg p-1 text-[#64748b] hover:bg-[#f1f5f9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-[#334155]">
              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
                <div className="font-bold text-[#006A4E]">Android (Chrome / Brave / Edge):</div>
                <p className="mt-1 text-xs leading-relaxed">
                  ব্রাউজারের উপরের ডানদিকে <strong>⋮ (তিন ডট)</strong> মেনুতে ক্লিক করে{" "}
                  <strong>&quot;Install app&quot;</strong> অথবা{" "}
                  <strong>&quot;Add to Home screen&quot;</strong> সিলেক্ট করুন।
                </p>
              </div>
              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
                <div className="font-bold text-[#1e73be]">iPhone / iPad (Safari):</div>
                <p className="mt-1 text-xs leading-relaxed">
                  নিচের <strong>Share (↑)</strong> বাটনে ক্লিক করে{" "}
                  <strong>&quot;Add to Home Screen&quot;</strong> ট্যাপ করুন।
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="mt-5 w-full rounded-xl bg-[#1e73be] py-2.5 text-sm font-bold text-white hover:bg-[#155a96]"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
}
