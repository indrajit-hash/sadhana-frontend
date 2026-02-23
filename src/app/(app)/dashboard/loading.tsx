import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-4 w-56 mt-1.5" />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-4 rounded" />
            </div>
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-32 mt-2" />
          </div>
        ))}
      </div>

      {/* Pipeline Funnel + Sources */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <div className="lg:col-span-3 rounded-lg border border-border bg-card p-5">
          <Skeleton className="h-5 w-32 mb-1" />
          <Skeleton className="h-3 w-56 mb-4" />
          <div className="space-y-3">
            {["New", "Screening", "Testing", "Interview", "Offer", "Closed", "Rejected"].map((s) => (
              <div key={s} className="flex items-center gap-3">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-6 rounded" style={{ width: `${Math.random() * 60 + 10}%` }} />
              </div>
            ))}
          </div>
        </div>
        <div className="lg:col-span-1 rounded-lg border border-border bg-card p-5">
          <Skeleton className="h-5 w-24 mb-1" />
          <Skeleton className="h-3 w-36 mb-4" />
          <Skeleton className="h-[280px] w-full rounded" />
        </div>
      </div>

      {/* JR Health + Financial */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1 rounded-lg border border-border bg-card p-5">
          <Skeleton className="h-5 w-20 mb-1" />
          <Skeleton className="h-3 w-40 mb-4" />
          <Skeleton className="h-[180px] w-[180px] rounded-full mx-auto" />
          <div className="flex justify-center gap-4 mt-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-3 w-12" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-2 rounded-lg border border-border bg-card p-5">
          <Skeleton className="h-5 w-36 mb-1" />
          <Skeleton className="h-3 w-48 mb-4" />
          <Skeleton className="h-[200px] w-full rounded" />
          <div className="mt-4 grid grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-lg border bg-muted/30 p-3">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-16 mt-1" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
