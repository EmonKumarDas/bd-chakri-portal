export default function JobDetailLoading() {
  return (
    <div className="min-h-screen bg-[#f7f8f9]">
      <div className="fixed left-0 right-0 top-0 z-50 h-1 overflow-hidden bg-blue-100">
        <div className="h-full w-2/3 animate-pulse bg-gradient-to-r from-[#1e73be] via-[#38bdf8] to-[#059669]" />
      </div>

      <div className="mx-auto max-w-[1220px] px-4 pt-20 sm:px-6">
        <div className="mb-5 flex items-center justify-center gap-3 rounded-2xl border border-[#e2e8f0] bg-white py-5 shadow-xs">
          <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#1e73be]/20 border-t-[#1e73be]" />
          <span className="text-sm font-bold text-[#1e73be]">
            সার্কুলারের বিস্তারিত লোড হচ্ছে...
          </span>
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6 lg:col-span-8">
            <div className="mb-3 flex gap-2">
              <div className="h-6 w-28 animate-pulse rounded-full bg-emerald-100" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-orange-100" />
            </div>
            <div className="h-8 w-11/12 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-8 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
            </div>
            <div className="mt-6 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-4 w-full animate-pulse rounded bg-slate-100"
                />
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-4">
            <div className="h-36 animate-pulse rounded-2xl border border-[#e2e8f0] bg-white" />
            <div className="h-56 animate-pulse rounded-2xl border border-[#e2e8f0] bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}
