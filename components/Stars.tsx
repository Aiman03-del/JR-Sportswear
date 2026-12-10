import { Star } from "./icons";

export default function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          aria-hidden
          className={n <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-ink/20"}
        />
      ))}
    </span>
  );
}
