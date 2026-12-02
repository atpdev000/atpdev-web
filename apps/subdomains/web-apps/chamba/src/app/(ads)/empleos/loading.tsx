export default function EmpleosLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="h-7 w-72 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-96 max-w-full rounded bg-slate-100 dark:bg-slate-800/70" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800 md:col-span-2" />
          <div className="h-11 rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/60" />
        </div>
      </div>

      {/* Cards grid skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
            <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800/70" />
            <div className="flex gap-2">
              <div className="h-6 w-24 rounded-lg bg-slate-100 dark:bg-slate-800" />
              <div className="h-6 w-20 rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
            <div className="h-9 w-full rounded-xl bg-slate-100 dark:bg-slate-800" />
          </div>
        ))}
      </div>
    </div>
  );
}

