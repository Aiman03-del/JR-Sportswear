import { cn } from "@/lib/utils";

// Brand spinner — one loading indicator for the whole shop/admin.
// Respects reduced-motion via motion-safe.
const sizes = { sm: "h-4 w-4 border-2", default: "h-5 w-5 border-2", lg: "h-8 w-8 border-[3px]" };

export function Spinner({
  size = "default",
  className,
  label = "Loading",
}: {
  size?: keyof typeof sizes;
  className?: string;
  label?: string;
}) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex shrink-0", className)}>
      <span
        aria-hidden
        className={cn(
          "block rounded-full border-brand/20 border-t-brand motion-safe:animate-spin",
          sizes[size]
        )}
      />
    </span>
  );
}
export default Spinner;
