export function HomeSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-44 rounded-3xl bg-emerald-200/60 dark:bg-emerald-950/60" />
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-16 rounded-2xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-2.5 h-20 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40" />
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <div className="h-20 rounded-2xl bg-white dark:bg-slate-900" />
        <div className="h-20 rounded-2xl bg-white dark:bg-slate-900" />
        <div className="h-20 rounded-2xl bg-white dark:bg-slate-900" />
      </div>
      <div className="space-y-2">
        <div className="h-16 rounded-2xl bg-white dark:bg-slate-900" />
        <div className="h-16 rounded-2xl bg-white dark:bg-slate-900" />
        <div className="h-16 rounded-2xl bg-white dark:bg-slate-900" />
      </div>
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div className="animate-pulse space-y-2.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="h-16 rounded-2xl bg-white dark:bg-slate-900"
        />
      ))}
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-56 rounded-3xl bg-white dark:bg-slate-900" />
      <div className="h-44 rounded-3xl bg-white dark:bg-slate-900" />
      <div className="h-44 rounded-3xl bg-white dark:bg-slate-900" />
    </div>
  );
}
