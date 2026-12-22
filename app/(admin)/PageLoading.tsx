import { Skeleton } from "@/components/ui/skeleton";

export default function PageLoading() {
  return (
    <div className="mx-auto grid max-w-6xl gap-4 px-4 py-6">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
