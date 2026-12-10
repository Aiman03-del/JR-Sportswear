export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16" aria-label="Loading">
      <div className="h-4 w-32 animate-pulse rounded bg-black/[0.08]" />
      <div className="mt-3 h-9 w-64 animate-pulse rounded bg-black/[0.08]" />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
            <div className="aspect-square bg-black/[0.06]" />
            <div className="space-y-2.5 p-4">
              <div className="h-3 w-1/3 rounded bg-black/[0.08]" />
              <div className="h-4 w-5/6 rounded bg-black/[0.08]" />
              <div className="h-9 rounded-xl bg-black/[0.08]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
