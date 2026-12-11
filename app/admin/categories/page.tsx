"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDown, ArrowUp, Eye, EyeOff, ImagePlus, LayoutDashboard, Pencil, Plus, Trash2,
} from "../../../components/icons";
import {
  countProductsInCategory, deleteCategory, getAllCategories, saveCategory,
  uploadCategoryImage, type StoreCategory,
} from "@/lib/api";
import { slugify } from "@/lib/types";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { btnGhost, btnPrimary, Card, EmptyState, ErrorBanner, inputCls, PageHeader, SkeletonRows } from "@/components/admin/ui";
import { IconTip } from "@/components/ui/tooltip";

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState<StoreCategory[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<StoreCategory | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [note, setNote] = useState("");
  const [image, setImage] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [target, setTarget] = useState<StoreCategory | null>(null);
  const [targetCount, setTargetCount] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getAllCategories();
      setRows(r.rows); setAvailable(r.available); setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load categories.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  function openForm(cat: StoreCategory | null) {
    setEditing(cat);
    setName(cat?.name ?? ""); setSlug(cat?.slug ?? ""); setSlugTouched(Boolean(cat));
    setNote(cat?.note ?? ""); setImage(cat?.image ?? ""); setIsActive(cat?.isActive ?? true);
    setFormOpen(true);
  }

  async function onPickImage(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      setImage(await uploadCategoryImage(file));
      toast.success("Image uploaded");
    } catch (e) {
      toast.error("Image upload failed", { description: e instanceof Error ? e.message : undefined });
    } finally { setUploading(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const finalSlug = slugify(slug || name);
    if (!name.trim() || !finalSlug) { toast.error("Enter a category name"); return; }
    if (rows.some((r) => r.slug === finalSlug && r.id !== editing?.id)) {
      toast.error("That slug is already used by another category"); return;
    }
    setBusy(true);
    try {
      await saveCategory({
        id: editing?.id, name, slug: finalSlug, note, image, isActive,
        sortOrder: editing?.sortOrder ?? rows.length,
      }, editing?.name);
      toast.success(editing ? "Category updated" : "Category added");
      setFormOpen(false); load();
    } catch (err) {
      toast.error("Could not save category", { description: err instanceof Error ? err.message : undefined });
    } finally { setBusy(false); }
  }

  async function move(index: number, dir: -1 | 1) {
    const other = rows[index + dir]; const current = rows[index];
    if (!other || !current) return;
    try {
      await saveCategory({ ...current, sortOrder: other.sortOrder });
      await saveCategory({ ...other, sortOrder: current.sortOrder });
      load();
    } catch { toast.error("Could not change the order"); }
  }

  async function toggleActive(cat: StoreCategory) {
    try {
      await saveCategory({ ...cat, isActive: !cat.isActive });
      toast.success(cat.isActive ? "Category hidden from site" : "Category shown on site");
      load();
    } catch { toast.error("Could not update category"); }
  }

  async function askDelete(cat: StoreCategory) {
    setTarget(cat); setTargetCount(null);
    setTargetCount(await countProductsInCategory(cat.name));
  }

  return (
    <>
      <PageHeader title="Categories"
        subtitle="Categories shown on the home page, menu, shop filter and product form. Add new ones, change images, reorder, or hide a category."
        action={<button onClick={() => openForm(null)} className={btnPrimary}><Plus size={16} /> Add Category</button>} />
      {error && <ErrorBanner message={error} />}
      {!available && !loading && (
        <ErrorBanner message="The categories table has not been created yet — run supabase/delta-categories.sql in Supabase. Until then the site uses the built-in categories." />
      )}
      <Card className="mt-6 overflow-hidden">
        {loading ? <SkeletonRows /> : rows.length === 0 ? (
          <EmptyState icon={<LayoutDashboard size={26} />} title="No categories yet"
            text="Use Add Category to create your first category." />
        ) : (
          <ul className="divide-y divide-black/[0.06]">
            {rows.map((r, i) => (
              <li key={r.id ?? r.slug} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <div className="flex shrink-0 flex-col">
                  <IconTip label="Move up" side="right">
                    <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move up: ${r.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink/40 transition hover:bg-brand-light hover:text-brand disabled:opacity-30">
                      <ArrowUp size={15} aria-hidden /></button>
                  </IconTip>
                  <IconTip label="Move down" side="right">
                    <button onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move down: ${r.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-ink/40 transition hover:bg-brand-light hover:text-brand disabled:opacity-30">
                      <ArrowDown size={15} aria-hidden /></button>
                  </IconTip>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.image} alt="" className="h-14 w-[74px] shrink-0 rounded-xl object-cover object-top" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{r.name}
                    {!r.isActive && <span className="ml-2 rounded-full bg-black/[0.06] px-2 py-0.5 text-[11px] font-bold text-ink/50">Hidden</span>}
                  </p>
                  <p className="truncate text-xs text-ink/50">/category/{r.slug}{r.note ? ` · ${r.note}` : ""}</p>
                </div>
                <IconTip label={r.isActive ? "Hide from site" : "Show on site"}>
                  <button onClick={() => toggleActive(r)} aria-label={`${r.isActive ? "Hide" : "Show"} category: ${r.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/40 transition hover:bg-brand-light hover:text-brand">
                    {r.isActive ? <Eye size={16} aria-hidden /> : <EyeOff size={16} aria-hidden />}</button>
                </IconTip>
                <IconTip label="Edit category">
                  <button onClick={() => openForm(r)} aria-label={`Edit category: ${r.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/40 transition hover:bg-brand-light hover:text-brand">
                    <Pencil size={16} aria-hidden /></button>
                </IconTip>
                <IconTip label="Delete category">
                  <button onClick={() => askDelete(r)} aria-label={`Delete category: ${r.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/40 transition hover:bg-pink-light hover:text-accent">
                    <Trash2 size={16} aria-hidden /></button>
                </IconTip>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit Category" : "Add Category"}</DialogTitle></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="cat-name">Name</label>
              <input id="cat-name" className={inputCls} value={name} placeholder="For example: Training Kits"
                onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} />
              {editing && name.trim() !== editing.name && (
                <p className="mt-1.5 text-xs text-ink/55">Products in “{editing.name}” will move to the new name automatically.</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="cat-slug">URL slug</label>
              <input id="cat-slug" className={inputCls} value={slug}
                onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} placeholder="training-kits" />
              <p className="mt-1.5 text-xs text-ink/55">Page address: /category/{slugify(slug || name) || "…"}</p>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="cat-note">Short note (shown on home card)</label>
              <input id="cat-note" className={inputCls} value={note}
                onChange={(e) => setNote(e.target.value)} placeholder="For example: Train hard, look sharp" />
            </div>
            <div>
              <span className="mb-1.5 block text-sm font-bold">Category image</span>
              <div className="flex items-center gap-3">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" className="h-16 w-24 rounded-xl object-cover object-top" />
                ) : (
                  <span className="flex h-16 w-24 items-center justify-center rounded-xl bg-black/[0.05] text-ink/35"><ImagePlus size={22} /></span>
                )}
                <button type="button" className={btnGhost} disabled={uploading}
                  onClick={() => fileRef.current?.click()}>
                  <ImagePlus size={16} /> {uploading ? "Uploading…" : image ? "Change image" : "Upload image"}
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden"
                  onChange={(e) => onPickImage(e.target.files?.[0])} />
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input type="checkbox" checked={isActive} className="h-4 w-4 accent-[#dd1c77]"
                onChange={(e) => setIsActive(e.target.checked)} />
              Show on site (active)
            </label>
            <DialogFooter>
              <button type="button" className={btnGhost} onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" disabled={busy || uploading} className={btnPrimary}>
                {busy ? "Saving…" : "Save Category"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this category?</AlertDialogTitle>
            <AlertDialogDescription>
              {target?.name}
              {targetCount === null ? " — checking products…" :
                targetCount > 0
                  ? ` — warning: ${targetCount} product${targetCount === 1 ? "" : "s"} use this category. They will stay in the shop but lose their category page until you move them.`
                  : " — no products use this category."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!target?.id) return;
              try {
                await deleteCategory(target.id);
                toast.success("Category deleted"); setTarget(null); load();
              } catch { toast.error("Could not delete category"); }
            }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
