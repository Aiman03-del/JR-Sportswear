"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, Pencil, Plus, Tag, Trash2, X } from "../../../components/icons";
import type { Coupon } from "@/lib/types";
import { taka } from "@/lib/types";
import { deleteCoupon, getCoupons, saveCoupon } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AppSelect } from "@/components/ui/app-select";
import { IconTip } from "@/components/ui/tooltip";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  btnPrimary, Card, EmptyState, ErrorBanner, Field, inputCls, PageHeader, SkeletonRows,
} from "@/components/admin/ui";

type Draft = {
  id?: string;
  code: string;
  type: "percent" | "fixed";
  value: string;
  minOrder: string;
  maxUses: string;
  expiresAt: string; // yyyy-mm-dd
  isActive: boolean;
};

const emptyDraft: Draft = {
  code: "", type: "percent", value: "10", minOrder: "0",
  maxUses: "", expiresAt: "", isActive: true,
};

const couponLabel = (c: Coupon) =>
  c.type === "percent" ? `${c.value}% off` : `${taka(c.value)} off`;

export default function AdminCouponsPage() {
  const { isAdmin, isStaff } = useAuth(); // staff view only; admin manages
  const [rows, setRows] = useState<Coupon[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCoupons();
      setRows(res.rows);
      setAvailable(res.available);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load coupons.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const edit = (c: Coupon) =>
    setDraft({
      id: c.id, code: c.code, type: c.type, value: String(c.value),
      minOrder: String(c.minOrder), maxUses: c.maxUses ? String(c.maxUses) : "",
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : "", isActive: c.isActive,
    });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || saving) return;
    const code = draft.code.trim().toUpperCase().replace(/\s+/g, "");
    const value = Number(draft.value);
    if (!code) { toast.error("Enter a coupon code."); return; }
    if (!Number.isFinite(value) || value <= 0) { toast.error("Enter a valid discount value."); return; }
    if (draft.type === "percent" && value > 100) { toast.error("Percent discount cannot be over 100."); return; }
    setSaving(true);
    try {
      await saveCoupon({
        id: draft.id,
        code,
        type: draft.type,
        value,
        minOrder: Math.max(0, Number(draft.minOrder) || 0),
        maxUses: draft.maxUses.trim() ? Math.max(1, Number(draft.maxUses) || 1) : null,
        expiresAt: draft.expiresAt
          ? new Date(`${draft.expiresAt}T23:59:59`).toISOString()
          : null,
        isActive: draft.isActive,
      });
      toast.success(draft.id ? "Coupon updated" : "Coupon created", { description: code });
      setDraft(null);
      load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save the coupon.";
      setError(msg);
      toast.error("Save failed", { description: msg });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!toDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteCoupon(toDelete.id);
      toast.success("Coupon deleted", { description: toDelete.code });
      setToDelete(null);
      load();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not delete the coupon.";
      toast.error("Delete failed", { description: msg });
    } finally {
      setDeleting(false);
    }
  };

  const expired = (c: Coupon) =>
    Boolean(c.expiresAt && new Date(c.expiresAt).getTime() < Date.now());

  return (
    <>
      <PageHeader
        title="Coupons"
        subtitle={
          isStaff
            ? "Discount codes customers can use at checkout. Staff can view; only admins can change them."
            : "Discount codes customers apply at checkout. Discount is enforced by the database on every order."
        }
        action={
          isAdmin && !draft ? (
            <button type="button" onClick={() => setDraft({ ...emptyDraft })} className={btnPrimary}>
              <Plus size={17} aria-hidden /> New Coupon
            </button>
          ) : undefined
        }
      />
      {error && <ErrorBanner message={error} />}
      {!available && !loading && (
        <ErrorBanner message="Coupons table is not set up yet — run supabase/delta-2026-12-11.sql in the Supabase SQL Editor, then reload this page." />
      )}

      {draft && isAdmin && (
        <Card className="mt-6 p-5 sm:p-6">
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Code *">
              <input
                required value={draft.code} autoFocus
                onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })}
                placeholder="EID10" className={`${inputCls} font-bold uppercase tracking-wide`}
              />
            </Field>
            <Field label="Discount type">
              <AppSelect
                aria-label="Discount type"
                value={draft.type}
                onValueChange={(v) => setDraft({ ...draft, type: v as Draft["type"] })}
                options={[
                  { value: "percent", label: "Percent (%)" },
                  { value: "fixed", label: "Fixed amount (Tk)" },
                ]}
              />
            </Field>
            <Field label={draft.type === "percent" ? "Percent off *" : "Amount off (Tk) *"}>
              <input
                required type="number" min={1} max={draft.type === "percent" ? 100 : undefined}
                value={draft.value}
                onChange={(e) => setDraft({ ...draft, value: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Minimum order (Tk)">
              <input
                type="number" min={0} value={draft.minOrder}
                onChange={(e) => setDraft({ ...draft, minOrder: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label="Max uses (blank = unlimited)">
              <input
                type="number" min={1} value={draft.maxUses}
                onChange={(e) => setDraft({ ...draft, maxUses: e.target.value })}
                placeholder="Unlimited" className={inputCls}
              />
            </Field>
            <Field label="Expires on (blank = never)">
              <input
                type="date" value={draft.expiresAt}
                onChange={(e) => setDraft({ ...draft, expiresAt: e.target.value })}
                className={inputCls}
              />
            </Field>
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox" checked={draft.isActive}
                onChange={(e) => setDraft({ ...draft, isActive: e.target.checked })}
                className="h-4 w-4 accent-[#dd1c77]"
              />
              Active
            </label>
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
              <button type="submit" disabled={saving} className={btnPrimary}>
                {saving
                  ? <><Loader2 size={16} className="animate-spin" aria-hidden /> Saving…</>
                  : <><Check size={16} aria-hidden /> {draft.id ? "Save changes" : "Create coupon"}</>}
              </button>
              <IconTip label="Cancel">
                <button
                  type="button" onClick={() => setDraft(null)} aria-label="Cancel"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 bg-white text-ink/70 transition hover:text-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                >
                  <X size={17} aria-hidden />
                </button>
              </IconTip>
            </div>
          </form>
        </Card>
      )}

      <Card className="mt-6 overflow-hidden">
        {loading ? (
          <SkeletonRows />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<Tag size={28} aria-hidden />}
            title="No coupons yet"
            text="Create a code like EID10 and customers can apply it at checkout for a discount."
          />
        ) : (
          <ul className="divide-y divide-black/[0.05]">
            {rows.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <span className="rounded-lg bg-brand-light px-2.5 py-1 font-display text-sm font-extrabold tracking-wide text-brand">
                  {c.code}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-bold">{couponLabel(c)}</span>
                  <span className="text-ink/55">
                    {c.minOrder > 0 ? ` · min ${taka(c.minOrder)}` : ""}
                    {` · used ${c.usedCount}${c.maxUses ? `/${c.maxUses}` : ""}`}
                    {c.expiresAt ? ` · expires ${c.expiresAt.slice(0, 10)}` : ""}
                    {c.ownerEmail ? ` · personal: ${c.ownerEmail}` : ""}
                    {c.source ? ` · ${c.source.replace("_", " ")}` : ""}
                  </span>
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                    !c.isActive
                      ? "bg-black/[0.06] text-ink/50"
                      : expired(c)
                        ? "bg-red-50 text-accent"
                        : "bg-green-50 text-green-700"
                  }`}
                >
                  {!c.isActive ? "Off" : expired(c) ? "Expired" : "Active"}
                </span>
                {isAdmin && (
                  <span className="flex items-center gap-1.5">
                    <IconTip label="Edit coupon">
                      <button
                        type="button" onClick={() => edit(c)} aria-label={`Edit coupon ${c.code}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 bg-white text-ink/70 transition hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                      >
                        <Pencil size={15} aria-hidden />
                      </button>
                    </IconTip>
                    <IconTip label="Delete coupon">
                      <button
                        type="button" onClick={() => setToDelete(c)} aria-label={`Delete coupon ${c.code}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-100"
                      >
                        <Trash2 size={15} aria-hidden />
                      </button>
                    </IconTip>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => { if (!open && !deleting) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this coupon?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? <>Coupon {toDelete.code} ({couponLabel(toDelete)}) will stop working at checkout immediately.</> : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={deleting} onClick={(e) => { e.preventDefault(); remove(); }}>
              {deleting ? <><Loader2 size={16} className="animate-spin" aria-hidden /> Deleting…</> : "Delete coupon"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
