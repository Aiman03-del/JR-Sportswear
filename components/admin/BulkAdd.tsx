"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertCircle, Check, Copy, Download, FileText, ImagePlus, Layers,
  Loader2, Package, Sparkles, Star, Trash2, UploadCloud, X,
} from "../icons";
import { createProduct, uploadProductImage } from "@/lib/api";
import { optimizeImage } from "@/lib/image";
import {
  csvToProductRows, downloadTextFile, guessTeamCategory, nameFromFilename, SAMPLE_CSV,
} from "@/lib/bulk";
import { aiProductAssist, AiNotConfiguredError } from "@/lib/ai-assist";
import { btnBrand, btnGhost, btnPrimary, Card, CardHeader, inputCls, PageHeader } from "@/components/admin/ui";
import { CategorySelect } from "./category-select";
import { onImgError } from "@/lib/img-fallback";
import { IconTip } from "@/components/ui/tooltip";

// Bulk add: drop many jersey photos (or import a CSV), fix names/prices
// in editable rows, optionally let AI polish name/description, then
// publish everything in one go. Failed rows stay for retry.

type RowStatus = "idle" | "working" | "done" | "error";

interface BulkRow {
  id: string;
  file: File | null;
  preview: string;
  imageUrl: string;
  name: string;
  team: string;
  category: string;
  price: string;
  oldPrice: string;
  stock: string;
  sizesText: string;
  badge: string;
  description: string;
  tagsText: string;
  featured: boolean;
  status: RowStatus;
  progress: number; // 0-100 while publishing
  error: string;
  aiBusy: boolean;
}

let seq = 0;
const newId = () => `row-${Date.now()}-${seq++}`;

const blankRow = (patch: Partial<BulkRow> = {}): BulkRow => ({
  id: newId(), file: null, preview: "", imageUrl: "", name: "", team: "",
  category: "Club Jerseys", price: "", oldPrice: "", stock: "10",
  sizesText: "M, L, XL, XXL", badge: "", description: "", tagsText: "", featured: false,
  status: "idle", progress: 0, error: "", aiBusy: false, ...patch,
});

const smallInput = `${inputCls} px-2.5 py-2 text-[13px]`;
const labelCls = "mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink/45";

export default function BulkAdd() {
  const [rows, setRows] = useState<BulkRow[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [aiAllBusy, setAiAllBusy] = useState(false);
  const [triedPublish, setTriedPublish] = useState(false);
  const [bulk, setBulk] = useState({ category: "Club Jerseys", price: "", stock: "", sizesText: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const csvRef = useRef<HTMLInputElement>(null);

  const patchRow = (id: string, patch: Partial<BulkRow>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const addFiles = (files: FileList | File[]) => {
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!images.length) {
      toast.error("No images found", { description: "Select JPG, PNG or WebP images." });
      return;
    }
    const added = images.map((file) => {
      const name = nameFromFilename(file.name);
      const guess = guessTeamCategory(name);
      return blankRow({
        file, preview: URL.createObjectURL(file), name,
        team: guess.team, category: guess.category,
      });
    });
    setRows((rs) => [...rs, ...added]);
    toast.success(`${added.length} images added`, {
      description: "Check the names and prices, then press Publish All.",
    });
  };

  const importCsv = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = csvToProductRows(await file.text());
      if (!parsed.length) {
        toast.error("No products found in the CSV", {
          description: "Download the sample CSV and format yours the same way.",
        });
        return;
      }
      setRows((rs) => [
        ...rs,
        ...parsed.map((p) =>
          blankRow({
            name: p.name, team: p.team, category: p.category, price: p.price,
            oldPrice: p.oldPrice, stock: p.stock, imageUrl: p.imageUrl,
            preview: p.imageUrl, description: p.description, badge: p.badge,
            featured: p.featured, sizesText: p.sizes,
          })
        ),
      ]);
      toast.success(`${parsed.length} products added from CSV`);
    } catch {
      toast.error("Could not read the CSV", { description: "Check that the file is a valid CSV." });
    }
  };

  const applyToAll = (field: "category" | "price" | "stock" | "sizesText") => {
    const value = bulk[field].trim();
    if (!value) {
      toast.error("Enter a value first", { description: "Enter a value in the bulk toolbar, then press Apply." });
      return;
    }
    setRows((rs) => rs.map((r) => (r.status === "done" ? r : { ...r, [field]: value })));
    toast.success("Applied to all rows");
  };

  const aiFillRow = async (row: BulkRow): Promise<boolean> => {
    if (!row.name.trim()) {
      toast.error("Enter a product name first");
      return false;
    }
    patchRow(row.id, { aiBusy: true });
    try {
      const s = await aiProductAssist({ name: row.name, team: row.team, category: row.category });
      patchRow(row.id, {
        name: s.name || row.name,
        team: s.team || row.team,
        category: s.category || row.category,
        badge: row.badge || s.badge,
        description: s.description || row.description,
        tagsText: s.tags.length ? s.tags.join(", ") : row.tagsText,
        aiBusy: false,
      });
      return true;
    } catch (e) {
      patchRow(row.id, { aiBusy: false });
      if (e instanceof AiNotConfiguredError) {
        toast.error("AI key is not set", {
          description: "Get a free GEMINI_API_KEY from Google AI Studio and add it to your Vercel environment variables to enable AI Fill. For now, names have been generated from the file names.",
        });
      } else {
        toast.error("AI Fill failed", {
          description: e instanceof Error ? e.message : "Please try again.",
        });
      }
      return false;
    }
  };

  const aiFillAll = async () => {
    const targets = rows.filter((r) => r.status !== "done" && !r.description.trim() && r.name.trim());
    if (!targets.length) {
      toast.info("Every row already has a description");
      return;
    }
    setAiAllBusy(true);
    let ok = 0;
    for (const row of targets) {
      if (await aiFillRow(row)) ok++;
      else break; // e.g. no key / quota — stop instead of spamming errors
    }
    setAiAllBusy(false);
    if (ok) toast.success(`${ok} products filled in with AI`);
  };

  const rowValid = (r: BulkRow) => r.name.trim() !== "" && Number(r.price) > 0;
  const pending = rows.filter((r) => r.status !== "done");
  const invalidCount = pending.filter((r) => !rowValid(r)).length;
  const doneCount = rows.filter((r) => r.status === "done").length;
  const overall = useMemo(
    () => (rows.length ? Math.round(rows.reduce((a, r) => a + (r.status === "done" ? 100 : r.progress), 0) / rows.length) : 0),
    [rows]
  );

  const publishAll = async () => {
    setTriedPublish(true);
    const targets = rows.filter((r) => r.status !== "done");
    if (!targets.length) return;
    if (targets.some((r) => !rowValid(r))) {
      toast.error("Some rows are missing a name or price", {
        description: "Fill in the fields marked in red, then press Publish again.",
      });
      return;
    }
    setPublishing(true);
    let ok = 0;
    const failed: string[] = [];
    for (const row of targets) {
      patchRow(row.id, { status: "working", progress: 10, error: "" });
      try {
        let image = row.imageUrl.trim();
        if (row.file && !image) {
          patchRow(row.id, { progress: 35 });
          const optimized = await optimizeImage(row.file, 1200, 0.82);
          image = await uploadProductImage(optimized.file);
          patchRow(row.id, { progress: 70, imageUrl: image });
        }
        await createProduct({
          name: row.name, team: row.team, category: row.category,
          price: Number(row.price),
          oldPrice: Number(row.oldPrice) || undefined,
          badge: row.badge, description: row.description,
          tags: row.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
          sizes: row.sizesText.split(",").map((s) => s.trim()).filter(Boolean),
          stock: Number(row.stock) || 0, featured: row.featured, image,
        });
        patchRow(row.id, { status: "done", progress: 100, error: "" });
        ok++;
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Publish failed.";
        patchRow(row.id, { status: "error", progress: 0, error: msg });
        failed.push(row.name || "Unnamed");
      }
    }
    setPublishing(false);
    if (ok) toast.success(`${ok} products published`, { description: "They are now visible in the shop." });
    if (failed.length)
      toast.error(`${failed.length} failed — those rows have been kept`, {
        description: "Check the errors, fix them, then press Publish All again.",
      });
  };

  return (
    <>
      <PageHeader
        title="Bulk Add Products"
        subtitle="Add many jersey photos at once — names are generated automatically from file names, then set prices and publish everything in one click. You can also add products by CSV and use AI to write descriptions."
        action={
          <Link href="/admin/products" className={btnGhost}>
            <Package size={16} aria-hidden /> All Products
          </Link>
        }
      />

      {/* Drop zone + CSV */}
      <Card className="mt-6 overflow-hidden">
        <div className="grid gap-0 md:grid-cols-[1fr_300px]">
          <div
            role="button"
            tabIndex={0}
            aria-label="Drop product images here or click to select"
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 px-6 py-10 text-center transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
              dragOver ? "bg-brand-light" : "bg-sand/50 hover:bg-sand"
            }`}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-white">
              <UploadCloud size={26} aria-hidden />
            </span>
            <p className="font-display text-lg font-extrabold tracking-tight">
              Drop images here, or click to select
            </p>
            <p className="max-w-md text-sm text-ink/55">
              Add as many images as you like — each image becomes one product. If the file name
              is clear (for example <code className="font-semibold text-brand">real-madrid-home.jpg</code>)
              the product name will be generated automatically too.
            </p>
            <input
              ref={fileRef} type="file" accept="image/*" multiple className="sr-only"
              onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
            />
          </div>
          <div className="border-t border-black/[0.06] px-5 py-5 md:border-l md:border-t-0">
            <p className="flex items-center gap-2 font-display font-extrabold tracking-tight">
              <FileText size={17} className="text-brand" aria-hidden /> CSV Import
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/55">
              Create a CSV from Excel or Google Sheets to add many products at once.
              If image_url is provided, no image upload is needed.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => csvRef.current?.click()} className={btnBrand}>
                <UploadCloud size={16} aria-hidden /> Import CSV
              </button>
              <button
                onClick={() => downloadTextFile("jr-sportswear-products-sample.csv", SAMPLE_CSV)}
                className={btnGhost}
              >
                <Download size={16} aria-hidden /> Sample CSV
              </button>
            </div>
            <input
              ref={csvRef} type="file" accept=".csv,text/csv" className="sr-only"
              onChange={(e) => { importCsv(e.target.files?.[0]); e.target.value = ""; }}
            />
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-brand-light/70 px-3.5 py-3 text-xs leading-relaxed text-brand-dark">
              <Sparkles size={15} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                <b>AI Fill:</b> Use AI to write the name, team and description for each row,
                or for all rows at once (a free Gemini key is required).
              </span>
            </p>
          </div>
        </div>
      </Card>

      {rows.length > 0 && (
        <>
          {/* Bulk-apply toolbar */}
          <Card className="mt-6 overflow-hidden">
            <CardHeader
              title="Apply to all at once"
              subtitle={`${rows.length} products · ${doneCount} published${invalidCount ? ` · ${invalidCount} missing name/price` : ""}`}
              action={
                <button onClick={aiFillAll} disabled={aiAllBusy || publishing} className={btnBrand}>
                  {aiAllBusy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
                  AI Fill All
                </button>
              }
            />
            <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <span className={labelCls}>Category</span>
                <div className="flex gap-2">
                  <CategorySelect
                    value={bulk.category}
                    onValueChange={(v) => setBulk({ ...bulk, category: v })}
                    ariaLabel="Bulk category"
                    size="sm"
                    className="min-w-0 flex-1"
                  />
                  <button onClick={() => applyToAll("category")} className={btnGhost}>Apply</button>
                </div>
              </div>
              <div>
                <span className={labelCls}>Price (Tk)</span>
                <div className="flex gap-2">
                  <input type="number" min={1} value={bulk.price} onChange={(e) => setBulk({ ...bulk, price: e.target.value })} className={smallInput} placeholder="1250" />
                  <button onClick={() => applyToAll("price")} className={btnGhost}>Apply</button>
                </div>
              </div>
              <div>
                <span className={labelCls}>Stock</span>
                <div className="flex gap-2">
                  <input type="number" min={0} value={bulk.stock} onChange={(e) => setBulk({ ...bulk, stock: e.target.value })} className={smallInput} placeholder="10" />
                  <button onClick={() => applyToAll("stock")} className={btnGhost}>Apply</button>
                </div>
              </div>
              <div>
                <span className={labelCls}>Sizes</span>
                <div className="flex gap-2">
                  <input value={bulk.sizesText} onChange={(e) => setBulk({ ...bulk, sizesText: e.target.value })} className={smallInput} placeholder="M, L, XL, XXL" />
                  <button onClick={() => applyToAll("sizesText")} className={btnGhost}>Apply</button>
                </div>
              </div>
            </div>
            {(publishing || doneCount > 0) && (
              <div className="px-5 pb-4">
                <div className="h-2.5 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuenow={overall} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${overall}%` }} />
                </div>
                <p className="mt-1.5 text-xs font-semibold text-ink/50">{overall}% complete</p>
              </div>
            )}
          </Card>

          {/* Editable rows */}
          <div className="mt-6 space-y-4">
            {rows.map((row, i) => {
              const invalid = triedPublish && row.status !== "done" && !rowValid(row);
              const done = row.status === "done";
              return (
                <Card key={row.id} className={`overflow-hidden ${done ? "opacity-75" : ""}`}>
                  <div className="flex flex-col gap-4 px-4 py-4 sm:px-5 lg:flex-row">
                    {/* Thumb + status */}
                    <div className="flex shrink-0 items-start gap-3 lg:w-36 lg:flex-col">
                      <div className="relative h-24 w-24 overflow-hidden rounded-2xl border border-black/[0.07] bg-sand lg:h-32 lg:w-32">
                        {row.preview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={row.preview} onError={onImgError} alt={row.name || "Product"} className="h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-ink/35">
                            <ImagePlus size={24} aria-hidden />
                            <span className="text-[11px] font-semibold">No photo</span>
                          </span>
                        )}
                        {done && (
                          <span className="absolute inset-0 flex items-center justify-center bg-brand/70 text-white">
                            <Check size={30} aria-hidden />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink/45">#{i + 1}{row.file ? ` · ${row.file.name}` : " · CSV"}</p>
                        {row.status === "working" && (
                          <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-brand">
                            <Loader2 size={13} className="animate-spin" aria-hidden /> Publishing… {row.progress}%
                          </p>
                        )}
                        {done && <p className="mt-1 text-xs font-bold text-green-700">Published ✓</p>}
                        {row.status === "error" && (
                          <p className="mt-1 flex items-start gap-1 text-xs font-semibold text-accent">
                            <AlertCircle size={13} className="mt-0.5 shrink-0" aria-hidden /> {row.error}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Fields */}
                    <fieldset disabled={done || publishing} className="min-w-0 flex-1">
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <label className="sm:col-span-2">
                          <span className={labelCls}>Product Name *</span>
                          <input
                            value={row.name} onChange={(e) => patchRow(row.id, { name: e.target.value })}
                            className={`${smallInput} ${invalid && !row.name.trim() ? "border-accent ring-4 ring-accent/15" : ""}`}
                            placeholder="Real Madrid Home Jersey 2026-27"
                          />
                        </label>
                        <label>
                          <span className={labelCls}>Team</span>
                          <input value={row.team} onChange={(e) => patchRow(row.id, { team: e.target.value })} className={smallInput} placeholder="Real Madrid" />
                        </label>
                        <label>
                          <span className={labelCls}>Category</span>
                          <CategorySelect
                            value={row.category}
                            onValueChange={(v) => patchRow(row.id, { category: v })}
                            size="sm"
                          />
                        </label>
                        <label>
                          <span className={labelCls}>Price (Tk) *</span>
                          <input
                            type="number" min={1} value={row.price}
                            onChange={(e) => patchRow(row.id, { price: e.target.value })}
                            className={`${smallInput} ${invalid && !(Number(row.price) > 0) ? "border-accent ring-4 ring-accent/15" : ""}`}
                            placeholder="1250"
                          />
                        </label>
                        <label>
                          <span className={labelCls}>Old Price (Tk)</span>
                          <input type="number" min={0} value={row.oldPrice} onChange={(e) => patchRow(row.id, { oldPrice: e.target.value })} className={smallInput} placeholder="1550" />
                        </label>
                        <label>
                          <span className={labelCls}>Stock</span>
                          <input type="number" min={0} value={row.stock} onChange={(e) => patchRow(row.id, { stock: e.target.value })} className={smallInput} />
                        </label>
                        <label>
                          <span className={labelCls}>Sizes</span>
                          <input value={row.sizesText} onChange={(e) => patchRow(row.id, { sizesText: e.target.value })} className={smallInput} placeholder="M, L, XL, XXL" />
                        </label>
                        <label>
                          <span className={labelCls}>Badge</span>
                          <input value={row.badge} onChange={(e) => patchRow(row.id, { badge: e.target.value })} className={smallInput} placeholder="New / Hot" />
                        </label>
                        <label className="flex cursor-pointer items-center gap-2.5 self-end rounded-xl border border-black/10 bg-sand/50 px-3 py-2.5">
                          <input
                            type="checkbox" checked={row.featured}
                            onChange={(e) => patchRow(row.id, { featured: e.target.checked })}
                            className="h-4 w-4 accent-[#dd1c77]"
                          />
                          <span className="flex items-center gap-1 text-[13px] font-bold">
                            <Star size={13} className="text-amber-500" aria-hidden /> Featured
                          </span>
                        </label>
                        <label className="sm:col-span-2 xl:col-span-4">
                          <span className={labelCls}>Tags (comma separated)</span>
                          <input
                            value={row.tagsText}
                            onChange={(e) => patchRow(row.id, { tagsText: e.target.value })}
                            className={smallInput}
                            placeholder="AI Fill writes search tags here"
                          />
                        </label>
                        <label className="sm:col-span-2 xl:col-span-4">
                          <span className={labelCls}>Description</span>
                          <textarea
                            rows={2} value={row.description}
                            onChange={(e) => patchRow(row.id, { description: e.target.value })}
                            className={`${smallInput} resize-y leading-relaxed`}
                            placeholder="Premium fan version jersey — breathable fabric, regular fit… (AI Fill can write this automatically)"
                          />
                        </label>
                        {!row.file && (
                          <label className="sm:col-span-2 xl:col-span-4">
                            <span className={labelCls}>Image URL</span>
                            <input
                              value={row.imageUrl}
                              onChange={(e) => patchRow(row.id, { imageUrl: e.target.value, preview: e.target.value })}
                              className={smallInput} placeholder="https://… (you can publish without an image and add one later)"
                            />
                          </label>
                        )}
                      </div>
                    </fieldset>

                    {/* Row actions */}
                    <div className="flex shrink-0 flex-nowrap items-center gap-2 lg:flex-col lg:items-end">
                      <IconTip label="AI Fill — use AI to write the name, team and description" side="left">
                        <button
                          onClick={() => aiFillRow(row)} disabled={row.aiBusy || done || publishing}
                          aria-label="AI Fill — use AI to write the name, team and description"
                          className={`${btnBrand} h-9 px-3 py-2 text-[13px]`}
                        >
                          {row.aiBusy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Sparkles size={15} aria-hidden />}
                          AI
                        </button>
                      </IconTip>
                      <IconTip label="Duplicate row" side="left">
                        <button
                          onClick={() => setRows((rs) => {
                            const at = rs.findIndex((r) => r.id === row.id);
                            const copy = { ...row, id: newId(), status: "idle" as RowStatus, progress: 0, error: "", imageUrl: row.file ? "" : row.imageUrl };
                            return [...rs.slice(0, at + 1), copy, ...rs.slice(at + 1)];
                          })}
                          disabled={publishing}
                          aria-label={`Duplicate row${row.name ? `: ${row.name}` : ""}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/15 bg-white text-ink/70 shadow-sm transition hover:border-brand/40 hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 disabled:opacity-60"
                        >
                          <Copy size={15} aria-hidden />
                        </button>
                      </IconTip>
                      <IconTip label="Remove row" side="left">
                        <button
                          onClick={() => setRows((rs) => rs.filter((r) => r.id !== row.id))}
                          disabled={publishing}
                          aria-label={`Remove row${row.name ? `: ${row.name}` : ""}`}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-accent transition hover:bg-accent hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25 disabled:opacity-60"
                        >
                          <Trash2 size={15} aria-hidden />
                        </button>
                      </IconTip>
                    </div>
                  </div>
                  {row.status === "working" && (
                    <div className="h-1.5 bg-sand">
                      <div className="h-full bg-accent transition-all duration-500" style={{ width: `${row.progress}%` }} />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {/* Sticky publish bar */}
          <div className="sticky bottom-4 z-20 mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-black/[0.07] bg-white/95 px-4 py-3 shadow-lift backdrop-blur sm:px-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink/60">
              <Layers size={16} className="text-brand" aria-hidden />
              {pending.length} remaining{doneCount ? ` · ${doneCount} published` : ""}
              {invalidCount > 0 && <span className="font-bold text-accent">· {invalidCount} missing name/price</span>}
            </p>
            <div className="ml-auto flex gap-3">
              <button
                onClick={() => setRows((rs) => rs.filter((r) => r.status === "done"))}
                disabled={publishing || !pending.length}
                className={btnGhost}
              >
                <X size={16} aria-hidden /> Clear pending
              </button>
              <button onClick={publishAll} disabled={publishing || !pending.length} className={`${btnPrimary} px-6 py-3`}>
                {publishing ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <UploadCloud size={17} aria-hidden />}
                {publishing ? "Publishing…" : `Upload & Publish All (${pending.length})`}
              </button>
            </div>
          </div>
        </>
      )}

      {rows.length === 0 && (
        <p className="mt-6 text-center text-sm text-ink/45">
          No products added yet — drop images above or import a CSV.
        </p>
      )}
    </>
  );
}
