"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Package, Save, Sparkles, Star, X } from "../icons";
import { aiProductAssist, AiNotConfiguredError } from "@/lib/ai-assist";
import { slugify, taka, type Product } from "@/lib/types";
import { createProduct, updateProduct, uploadProductImage, type ProductInput } from "@/lib/api";
import { btnBrand, btnGhost, Card, CardHeader, Field, inputCls } from "@/components/admin/ui";
import { CategorySelect } from "./category-select";
import { toast } from "sonner";
import { formatBytes, optimizeImage } from "@/lib/image";
import { imgSrc, onImgError } from "@/lib/img-fallback";

interface FormState extends ProductInput {
  sizesText: string;
  tagsText: string;
}

const blank: FormState = {
  name: "", team: "", category: "Club Jerseys", price: 0, oldPrice: undefined,
  badge: "", description: "", tags: [], tagsText: "", sizes: ["M", "L", "XL", "XXL"], sizesText: "M, L, XL, XXL",
  stock: 0, featured: false, isActive: true, image: "",
};

function Section({
  title, subtitle, children, action,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title={title} subtitle={subtitle} action={action} />
      <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">{children}</div>
    </Card>
  );
}

/** Shared add/edit product form used by /admin/products/new and /admin/products/[id]/edit. */
export default function ProductForm({ existing }: { existing?: Product }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(
    existing
      ? {
          name: existing.name, team: existing.team, category: existing.category,
          price: existing.price, oldPrice: existing.oldPrice, badge: existing.badge ?? "",
          description: existing.description, tags: existing.tags ?? [],
          tagsText: (existing.tags ?? []).join(", "), sizes: existing.sizes,
          sizesText: existing.sizes.join(", "), stock: existing.stock,
          featured: existing.featured, isActive: existing.isActive !== false, image: existing.image,
        }
      : { ...blank }
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoInfo, setPhotoInfo] = useState("");
  const [formError, setFormError] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  const aiFill = async () => {
    if (!form.name.trim()) {
      toast.error("Enter a product name first", { description: "AI will write the description from the name." });
      return;
    }
    setAiBusy(true);
    try {
      const s = await aiProductAssist({ name: form.name, team: form.team, category: form.category });
      // Functional update: apply every AI field (incl. description + tags)
      // against the latest form state, not the click-time snapshot.
      setForm((f) => ({
        ...f,
        name: s.name || f.name,
        team: s.team || f.team,
        category: s.category || f.category,
        badge: f.badge || s.badge,
        description: s.description || f.description,
        tags: s.tags.length ? s.tags : f.tags,
        tagsText: s.tags.length ? s.tags.join(", ") : f.tagsText,
      }));
      toast.success("Filled in with AI", { description: "Review the name and description and adjust as needed." });
    } catch (e) {
      if (e instanceof AiNotConfiguredError) {
        toast.error("AI key is not set", {
          description: "Get a free GEMINI_API_KEY from Google AI Studio and add it to your Vercel environment variables to enable AI Fill.",
        });
      } else {
        toast.error("AI Fill failed", { description: e instanceof Error ? e.message : "Please try again." });
      }
    } finally {
      setAiBusy(false);
    }
  };

  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  const onPhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      // Resize to max 1200px + WebP in the browser first, so storage
      // stays small (~100-300KB per jersey photo).
      const optimized = await optimizeImage(file, 1200, 0.82);
      const url = await uploadProductImage(optimized.file);
      set({ image: url });
      const info = `${formatBytes(optimized.originalSize)} → ${formatBytes(optimized.optimizedSize)}${optimized.width ? ` · ${optimized.width}×${optimized.height} WebP` : ""}`;
      setPhotoInfo(info);
      toast.success("Photo uploaded", { description: `Optimized ${info}` });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Photo upload failed.";
      setFormError(msg);
      toast.error("Photo upload failed", { description: msg });
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    const { sizesText: _sizesText, tagsText, ...rest } = form;
    const data: ProductInput = {
      ...rest,
      sizes: form.sizesText.split(",").map((s) => s.trim()).filter(Boolean),
      tags: tagsText.split(",").map((t) => t.trim()).filter(Boolean),
    };
    try {
      if (existing) await updateProduct(existing.id, data);
      else await createProduct(data);
      toast.success(existing ? "Product updated" : "Product added", { description: data.name });
      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save the product.";
      setFormError(msg);
      toast.error("Could not save product", { description: msg });
      setSaving(false);
    }
  };

  const discount =
    form.oldPrice && form.price > 0 && form.oldPrice > form.price
      ? Math.round((1 - form.price / form.oldPrice) * 100)
      : 0;

  return (
    <form onSubmit={save} className="mt-6">
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_340px]">
        {/* ---- Left: grouped form sections ---- */}
        <div className="space-y-6">
          <Section title="Basic Information" subtitle="Name, team and category shown on the shop">
            <Field
              label="Product Name *"
              className="sm:col-span-2"
              hint={<>URL slug: <code className="font-semibold text-brand">/product/{slugify(form.name) || "your-product-name"}</code></>}
            >
              <input
                required value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                className={inputCls}
                placeholder="Real Madrid Home Jersey 2026-27"
              />
            </Field>
            <Field label="Team" hint="Club or country, e.g. Real Madrid">
              <input value={form.team} onChange={(e) => set({ team: e.target.value })} className={inputCls} placeholder="Real Madrid" />
            </Field>
            <Field label="Category" hint="Decides which category page it appears on">
              <CategorySelect value={form.category} onValueChange={(v) => set({ category: v })} />
            </Field>
            <Field label="Badge" hint="Optional label on the product card — Hot, New, Best Seller…">
              <input value={form.badge ?? ""} onChange={(e) => set({ badge: e.target.value })} className={inputCls} placeholder="New" />
            </Field>
            <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-black/10 bg-sand/50 px-4 py-3 transition hover:border-brand/40">
              <input
                type="checkbox" checked={form.featured}
                onChange={(e) => set({ featured: e.target.checked })}
                className="h-[18px] w-[18px] shrink-0 accent-[#dd1c77]"
              />
              <span className="text-sm">
                <span className="flex items-center gap-1.5 font-bold">
                  <Star size={14} className="text-amber-500" aria-hidden /> Featured product
                </span>
                <span className="text-xs text-ink/50">Shown in the homepage featured section</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-black/10 bg-sand/50 px-4 py-3 transition hover:border-brand/40">
              <input
                type="checkbox" checked={form.isActive !== false}
                onChange={(e) => set({ isActive: e.target.checked })}
                className="h-[18px] w-[18px] shrink-0 accent-[#dd1c77]"
              />
              <span className="text-sm">
                <span className="block font-bold">Visible in shop</span>
                <span className="text-xs text-ink/50">Untick to hide this product from customers</span>
              </span>
            </label>
          </Section>

          <Section title="Pricing & Stock" subtitle="Prices in Bangladeshi taka (Tk), stock shown to customers">
            <Field label="Price (Tk) *" hint="Selling price customers pay">
              <input
                required type="number" min={1} value={form.price || ""}
                onChange={(e) => set({ price: Number(e.target.value) })}
                className={inputCls} placeholder="1250"
              />
            </Field>
            <Field
              label="Old Price (Tk)"
              hint={discount ? `Shows as ${discount}% off on the shop` : "Optional — shows a crossed-out price + discount"}
            >
              <input
                type="number" min={0} value={form.oldPrice ?? ""}
                onChange={(e) => set({ oldPrice: Number(e.target.value) || undefined })}
                className={inputCls} placeholder="1550"
              />
            </Field>
            <Field label="Stock" hint="0 shows “Out of stock” and blocks ordering">
              <input
                type="number" min={0} value={form.stock}
                onChange={(e) => set({ stock: Number(e.target.value) })}
                className={inputCls}
              />
            </Field>
            <Field label="Sizes" hint="Comma separated, e.g. M, L, XL, XXL">
              <input
                value={form.sizesText}
                onChange={(e) => set({ sizesText: e.target.value })}
                className={inputCls} placeholder="M, L, XL, XXL"
              />
            </Field>
          </Section>

          <Section
            title="Description"
            subtitle="Fabric, fit and anything buyers should know"
            action={
              <button
                type="button" onClick={aiFill} disabled={aiBusy}
                className={`${btnBrand} px-3.5 py-2 text-[13px]`}
                title="Use AI to write the name, team and description"
              >
                {aiBusy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Sparkles size={15} aria-hidden />}
                AI Fill
              </button>
            }
          >
            <Field label="Product Description" className="sm:col-span-2">
              <textarea
                rows={4} value={form.description}
                onChange={(e) => set({ description: e.target.value })}
                className={`${inputCls} resize-y leading-relaxed`}
                placeholder="Premium fan version jersey — breathable fabric, regular fit…"
              />
            </Field>
            <Field label="Tags" hint="Comma separated search tags — AI Fill writes these too" className="sm:col-span-2">
              <input
                value={form.tagsText}
                onChange={(e) => set({ tagsText: e.target.value })}
                className={inputCls} placeholder="real madrid, home jersey, fan version"
              />
            </Field>
          </Section>
        </div>

        {/* ---- Right: photo + live preview (sticky on desktop) ---- */}
        <div className="min-w-0 space-y-6 xl:sticky xl:top-6">
          <Card className="overflow-hidden">
            <CardHeader title="Product Photo *" subtitle="Square photos look best on the shop" />
            <div className="px-5 py-5">
              {form.image ? (
                <div className="relative overflow-hidden rounded-2xl border border-black/[0.07] bg-sand">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imgSrc(form.image)} onError={onImgError} alt="Product preview" className="aspect-square w-full object-cover" />
                  {form.badge && (
                    <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-white">
                      {form.badge}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="absolute right-3 top-3 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">
                      -{discount}%
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-black/20 bg-sand/60 text-ink/40">
                  <Package size={36} aria-hidden />
                  <p className="text-sm font-semibold">No photo yet</p>
                </div>
              )}

              <label
                className={`mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-black/25 bg-white px-4 py-3.5 text-sm font-bold transition hover:border-brand hover:text-brand focus-within:ring-4 focus-within:ring-brand/20 ${uploading ? "pointer-events-none opacity-60" : ""}`}
              >
                {uploading ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ImagePlus size={18} aria-hidden />}
                {uploading ? "Optimizing & uploading…" : form.image ? "Replace photo" : "Upload photo"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhotoFile(e.target.files?.[0])} />
              </label>
              <input
                required value={form.image}
                onChange={(e) => set({ image: e.target.value })}
                className={`${inputCls} mt-3`}
                placeholder="…or paste an image URL"
                aria-label="Product image URL"
              />
              <p className="mt-2 text-xs leading-relaxed text-ink/50">
                Photos are resized (max 1200px) and compressed to WebP automatically
                before upload, so each one stays around 100–300KB.
                {photoInfo && <span className="mt-1 block font-semibold text-brand">Last upload: {photoInfo}</span>}
              </p>
            </div>
          </Card>

          {/* Mini storefront preview */}
          <Card className="overflow-hidden">
            <CardHeader title="Shop Preview" subtitle="How the card will look to customers" />
            <div className="px-5 py-5">
              <p className="text-xs font-bold uppercase tracking-wider text-ink/40">
                {form.category}{form.team ? ` · ${form.team}` : ""}
              </p>
              <p className="mt-1 line-clamp-2 font-display font-extrabold leading-snug">
                {form.name || "Your product name"}
              </p>
              <p className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-xl font-black text-brand">
                  {form.price ? taka(form.price) : "Tk 0"}
                </span>
                {form.oldPrice ? (
                  <span className="text-sm text-ink/40 line-through">{taka(form.oldPrice)}</span>
                ) : null}
                <span className={`ml-auto text-xs font-bold ${form.stock > 0 ? "text-green-700" : "text-accent"}`}>
                  {form.stock > 0 ? `${form.stock} in stock` : "Out of stock"}
                </span>
              </p>
              <p className="mt-2 truncate text-xs text-ink/45">
                /product/{slugify(form.name) || "your-product-name"}
              </p>
            </div>
          </Card>
        </div>
      </div>

      {formError && (
        <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-accent">
          {formError}
        </p>
      )}

      {/* Sticky action bar */}
      <div className="sticky bottom-4 z-20 mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-black/[0.07] bg-white/95 px-4 py-3 shadow-lift backdrop-blur sm:px-5">
        <p className="hidden text-sm text-ink/55 sm:block">
          {existing ? "Changes go live on the shop as soon as you save." : "The product goes live on the shop as soon as you add it."}
        </p>
        <div className="ml-auto flex gap-3">
          <Link href="/admin/products" className={btnGhost}>
            <X size={16} aria-hidden /> Cancel
          </Link>
          <button disabled={saving || uploading} className={`${btnBrand} px-6 py-3`}>
            {saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Save size={16} aria-hidden />}
            {saving ? "Saving…" : existing ? "Save Changes" : "Add Product"}
          </button>
        </div>
      </div>
    </form>
  );
}
