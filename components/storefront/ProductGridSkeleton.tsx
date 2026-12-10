import { Skeleton } from "@/components/ui/skeleton";

// Product-card grid placeholder used while products fetch (shop + home).
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 gap-4 py-10 sm:gap-6 md:grid-cols-3 xl:grid-cols-4"
      role="status"
      aria-label="Loading products"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
          <Skeleton className="aspect-square rounded-none bg-black/[0.06]" />
          <div className="space-y-2.5 p-4">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-10 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}
export default ProductGridSkeleton;
