import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-12 gap-4 md:gap-5" aria-busy="true" aria-label="Ачаалж байна">
      <Skeleton className="col-span-12 h-[230px] rounded-card lg:col-span-7" />
      <Skeleton className="col-span-12 h-[230px] rounded-card lg:col-span-5" />
      <Skeleton className="col-span-12 h-[340px] rounded-card lg:col-span-7" />
      <Skeleton className="col-span-12 h-[340px] rounded-card lg:col-span-5" />
      <Skeleton className="col-span-12 h-[320px] rounded-card lg:col-span-8" />
      <Skeleton className="col-span-12 h-[320px] rounded-card lg:col-span-4" />
    </div>
  );
}
