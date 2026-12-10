"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Ban, Loader2, MessageSquare, Star } from "./icons";
import Stars from "./Stars";
import { useAuth, userDisplayName } from "@/lib/auth";
import { getMyProfile, getProductReviews, submitReview } from "@/lib/api";
import type { ProductReview } from "@/lib/types";

/** Approved customer reviews + review form (pending admin approval). */
export default function ProductReviews({ productId }: { productId: string }) {
  const { user, loading: authLoading } = useAuth();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let alive = true;
    getProductReviews(productId)
      .then((r) => alive && setReviews(r))
      .catch(() => alive && setReviews([]))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [productId]);

  useEffect(() => {
    if (!user) { setBlocked(false); return; }
    getMyProfile(user.id).then((p) => setBlocked(Boolean(p?.isBlocked))).catch(() => {});
  }, [user]);

  const avg = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || submitting) return;
    setSubmitting(true);
    try {
      await submitReview({
        productId,
        userId: user.id,
        customerName: userDisplayName(user),
        rating,
        comment,
      });
      toast.success("Review submitted", {
        description: "Thank you! Your review will appear here once it is approved.",
      });
      setComment("");
      setRating(5);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Review could not be submitted.";
      toast.error("Review failed", { description: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-16" aria-label="Customer reviews">
      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">Reviews</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-3">
        <h2 className="font-display text-3xl font-extrabold tracking-tight">Customer Reviews</h2>
        {reviews.length > 0 && (
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink/60">
            <Stars rating={avg} size={17} /> {avg.toFixed(1)} · {reviews.length} review{reviews.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {loading ? (
            <p className="text-sm text-ink/50">Loading reviews…</p>
          ) : reviews.length === 0 ? (
            <div className="rounded-2xl border border-black/[0.06] bg-white p-8 text-center shadow-card">
              <MessageSquare size={28} className="mx-auto text-brand" aria-hidden />
              <p className="mt-3 font-display text-lg font-extrabold">No reviews yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink/55">
                Be the first to review this jersey — your review appears here after a quick approval.
              </p>
            </div>
          ) : (
            reviews.map((r) => (
              <article key={r.id} className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-center gap-3">
                  <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-brand font-display text-sm font-extrabold text-white">
                    {(r.customerName || "C").trim().charAt(0).toUpperCase()}
                  </span>
                  <span>
                    <span className="block font-bold">{r.customerName}</span>
                    <span className="block text-xs text-ink/50">
                      {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </span>
                  <span className="ml-auto"><Stars rating={r.rating} /></span>
                </div>
                {r.comment && <p className="mt-3 leading-relaxed text-ink/80">{r.comment}</p>}
              </article>
            ))
          )}
        </div>

        <aside className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-card">
          <h3 className="font-display text-lg font-extrabold">Write a review</h3>
          {authLoading ? (
            <p className="mt-3 text-sm text-ink/50">Checking login…</p>
          ) : !user ? (
            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              <Link href="/login" className="font-bold text-brand hover:underline">Log in</Link> to
              review this jersey. New here?{" "}
              <Link href="/signup" className="font-bold text-brand hover:underline">Create an account</Link>.
            </p>
          ) : blocked ? (
            <p role="alert" className="mt-3 flex gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">
              <Ban size={18} className="shrink-0" aria-hidden />
              Your account is blocked, so you cannot post reviews. Contact the store if you think this is a mistake.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-4">
              <div>
                <p className="text-sm font-bold">Your rating</p>
                <div className="mt-1.5 flex gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={rating === n}
                      aria-label={`${n} star${n !== 1 ? "s" : ""}`}
                      onClick={() => setRating(n)}
                      className="rounded-lg p-1 transition hover:scale-110 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                    >
                      <Star size={26} aria-hidden className={n <= rating ? "fill-amber-400 text-amber-400" : "text-ink/25"} />
                    </button>
                  ))}
                </div>
              </div>
              <label className="block text-sm font-bold">
                Your review
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                  rows={4}
                  maxLength={1000}
                  placeholder="Tell us about the jersey quality and fit…"
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-normal outline-none transition placeholder:text-ink/35 focus:border-brand focus:ring-4 focus:ring-brand/10"
                />
              </label>
              <button
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 font-bold text-white shadow transition hover:bg-accent-dark disabled:opacity-60"
              >
                {submitting && <Loader2 size={17} className="animate-spin" aria-hidden />}
                {submitting ? "Submitting…" : "Submit review"}
              </button>
              <p className="text-center text-xs text-ink/50">
                Your review will be published after approval.
              </p>
            </form>
          )}
        </aside>
      </div>
    </section>
  );
}
