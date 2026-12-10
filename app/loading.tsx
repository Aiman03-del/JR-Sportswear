import { Skeleton } from "@/components/ui/skeleton";
import { ProductGridSkeleton } from "@/components/storefront/ProductGridSkeleton";

// Route-level loading skeleton (header/footer stay, page content pulses).
export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16" role="status" aria-label="Loading page">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="mt-3 h-9 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      <ProductGridSkeleton count={8} />
    </div>
  );
}
