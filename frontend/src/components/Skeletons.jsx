export function ScoreCardSkeleton() {
  return (
    <div className="card p-6" aria-busy="true" aria-label="Loading match scorecard">
      <div className="flex items-center justify-between gap-4">
        <div className="skeleton h-6 w-36" />
        <div className="skeleton h-6 w-24 rounded-full" />
      </div>
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="skeleton h-5 w-48" />
          <div className="skeleton h-12 w-44" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="skeleton h-16 w-24" />
          <div className="skeleton h-16 w-24" />
          <div className="skeleton h-16 w-24" />
        </div>
      </div>
      <div className="mt-6 flex gap-2">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="skeleton h-9 w-9 rounded-full" />
        ))}
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="card-muted flex items-center gap-3 p-3.5">
          <div className="skeleton h-9 w-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800" aria-busy="true">
      <div className="grid gap-3 border-b border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-navy-900" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="skeleton h-4 w-20" />
        ))}
      </div>
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid gap-3 p-4"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className="skeleton h-4 w-16" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
