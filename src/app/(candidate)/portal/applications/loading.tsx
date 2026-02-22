import { Skeleton } from "@/components/ui/skeleton";

export default function ApplicationsLoading() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <Skeleton className="h-6 w-36 mb-2" />
      <Skeleton className="h-4 w-56 mb-6" />

      {/* Tab bar */}
      <div className="flex gap-4 border-b border-border pb-2 mb-4">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-20" />
      </div>

      {/* List rows */}
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-lg border border-border bg-card p-4 flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1">
              <Skeleton className="h-8 w-8 rounded-md shrink-0" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
