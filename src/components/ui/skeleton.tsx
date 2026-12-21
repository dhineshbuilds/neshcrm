export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="mx-auto max-w-6xl space-y-4 animate-pulse">
      <div className="h-4 w-72 rounded bg-gray-200/80" />
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4">
        <div className="h-9 flex-1 min-w-[200px] rounded-lg bg-gray-100" />
        <div className="h-9 w-32 rounded-lg bg-gray-100" />
        <div className="h-9 w-32 rounded-lg bg-gray-100" />
        <div className="h-9 w-28 rounded-lg bg-purple-100" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="h-10 border-b border-gray-200 bg-gray-50" />
        <div className="divide-y divide-gray-100">
          {Array.from({ length: rows }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              <div className="h-4 w-8 rounded bg-gray-100" />
              <div className="h-4 flex-1 rounded bg-gray-100" />
              <div className="h-5 w-20 rounded-full bg-gray-100" />
              <div className="h-4 w-28 rounded bg-gray-100" />
              <div className="h-5 w-24 rounded-full bg-gray-100" />
              <div className="h-7 w-16 rounded-lg bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-gray-100" />
              <div className="h-8 w-8 rounded-lg bg-gray-100" />
            </div>
            <div className="h-7 w-12 rounded bg-gray-200" />
            <div className="h-3 w-28 rounded bg-gray-100" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="h-72 rounded-2xl border border-gray-200 bg-white p-5" />
        <div className="h-72 rounded-2xl border border-gray-200 bg-white p-5" />
      </div>
    </div>
  );
}
