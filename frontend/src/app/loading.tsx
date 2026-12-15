export default function RootLoading() {
  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      {/* Top animated progress bar */}
      <div className="fixed left-0 right-0 top-0 z-50 h-1 overflow-hidden bg-blue-100">
        <div className="h-full w-1/2 animate-[pulse_1s_ease-in-out_infinite] bg-gradient-to-r from-[#1e73be] via-[#38bdf8] to-[#059669]" />
      </div>

      {/* Header Skeleton */}
      <div className="border-b border-[#e2e8f0] bg-white">
        <div className="mx-auto flex max-w-[1220px] items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-xl bg-slate-200" />
            <div className="space-y-1.5">
              <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
              <div className="h-2.5 w-44 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
          <div className="hidden gap-3 lg:flex">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-8 w-20 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1220px] px-4 pt-5 sm:px-6">
        {/* Centered Spin Loader */}
        <div className="mb-5 flex items-center justify-center gap-3 rounded-2xl border border-[#e2e8f0] bg-white py-5 shadow-xs">
          <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#1e73be]/20 border-t-[#1e73be]" />
          <span className="text-sm font-bold text-[#1e73be]">
            কনটেন্ট লোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...
          </span>
        </div>

        {/* Live Stats Skeleton */}
        <div className="mb-5 rounded-2xl border border-[#e2e8f0] bg-white p-4">
          <div className="mb-3 h-5 w-72 animate-pulse rounded bg-slate-200" />
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        </div>

        {/* Main 2-Column Skeleton */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex gap-4 rounded-[14px] border border-[#e2e8f0] bg-white p-4"
              >
                <div className="h-16 w-16 shrink-0 animate-pulse rounded-2xl bg-slate-200" />
                <div className="flex-1 space-y-2.5">
                  <div className="flex gap-2">
                    <div className="h-5 w-24 animate-pulse rounded-full bg-emerald-100" />
                    <div className="h-5 w-16 animate-pulse rounded-full bg-amber-100" />
                  </div>
                  <div className="h-5 w-11/12 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="h-6 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 lg:col-span-4">
            <div className="h-64 animate-pulse rounded-2xl border border-[#e2e8f0] bg-white" />
            <div className="h-64 animate-pulse rounded-2xl border border-[#e2e8f0] bg-white" />
          </div>
        </div>
      </main>
    </div>
  );
}
