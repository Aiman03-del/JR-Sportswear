import { cn } from "@/lib/utils";

// shadcn-style skeleton block — pulse placeholder while content loads.
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn("rounded-md bg-black/[0.08] motion-safe:animate-pulse", className)}
      {...props}
    />
  );
}
export default Skeleton;
