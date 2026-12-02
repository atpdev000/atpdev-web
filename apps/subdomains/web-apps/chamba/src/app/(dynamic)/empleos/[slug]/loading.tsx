export default function JobDetailLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
      {/* Breadcrumb */}
      <div className="h-4 w-64 rounded bg-slate-200 dark:bg-slate-800" />

      {/* Header card */}
      <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-200 dark:bg-slate-800 shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="h-3.5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-7 w-full max-w-2xl rounded-lg bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-24 rounded bg-slate-300 dark:bg-slate-700" />
            </div>
          ))}
        </div>

        <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800/70" />

        <div className="flex flex-wrap gap-2.5 pt-2">
          <div className="h-10 w-48 rounded-xl bg-emerald-200 dark:bg-emerald-950" />
          <div className="h-10 w-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-10 w-32 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>

      {/* Main 2-col layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="h-6 w-72 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
            <div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
          </div>
        </div>
        <div className="space-y-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-11 rounded-xl bg-emerald-200 dark:bg-emerald-950" />
            <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    </div>
  );
}

