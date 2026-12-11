"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { SIZES } from "./options";
import { AppSelect } from "@/components/ui/app-select";
import { useShop } from "@/lib/store";
import { site } from "@/lib/site";
import { taka } from "@/lib/types";
import { imageFileToDataUrl } from "@/lib/image";
import { Repeat, UploadCloud, X } from "@/components/icons";
import { IconTip } from "@/components/ui/tooltip";

const input =
  "w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-cyan focus:ring-4 focus:ring-cyan/20";

type Slot = "front" | "back";

function DesignDropzone({
  label,
  required,
  image,
  busy,
  onFile,
  onRemove,
}: {
  label: string;
  required?: boolean;
  image: string;
  busy: boolean;
  onFile: (file: File | undefined) => void;
  onRemove: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <p className="mb-2 text-sm font-extrabold uppercase italic">
        {label} {required ? <span className="text-accent">*</span> : <span className="font-semibold normal-case text-ink/50">(optional)</span>}
      </p>
      <div
        role="button"
        tabIndex={0}
        aria-label={`${label} design image`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); onFile(e.dataTransfer.files?.[0]); }}
        className={`relative flex min-h-56 cursor-pointer items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed bg-white transition ${
          dragging ? "border-accent bg-pink-light" : "border-black/20 hover:border-cyan"
        }`}
      >
        {image ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={`${label} design preview`} className="max-h-80 w-full object-contain" />
            <IconTip label={`Replace ${label.toLowerCase()} image`}>
              <button type="button" aria-label={`Replace ${label.toLowerCase()} image`}
                onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
                onKeyDown={(e) => e.stopPropagation()}
                className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-ink">
                <Repeat size={13} aria-hidden /> Replace
              </button>
            </IconTip>
            <IconTip label={`Remove ${label.toLowerCase()} image`} side="left">
              <button type="button" aria-label={`Remove ${label.toLowerCase()} image`}
                onClick={(e) => { e.stopPropagation(); onRemove(); }}
                onKeyDown={(e) => e.stopPropagation()}
                className="absolute right-3 top-3 rounded-full bg-ink/80 p-2 text-white shadow transition hover:bg-accent">
                <X size={15} aria-hidden />
              </button>
            </IconTip>
          </>
        ) : (
          <span className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <UploadCloud size={36} className="text-cyan" aria-hidden />
            <span className="text-sm font-extrabold uppercase italic">
              {busy ? "Preparing image…" : "Drop image here or tap to upload"}
            </span>
            <span className="text-xs text-ink/55">JPG, PNG or WebP, up to 15 MB. We compress it automatically.</span>
          </span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          disabled={busy}
          onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }}
        />
      </div>
    </div>
  );
}

export function UploadDesignForm() {
  const { addCustomToCart } = useShop();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [busy, setBusy] = useState<Slot | null>(null);
  const [size, setSize] = useState("L");
  const [qty, setQty] = useState(1);
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [phone, setPhone] = useState("");

  const unit = site.customJersey.basePrice;
  const total = unit * qty;

  async function onFile(slot: Slot, file: File | undefined) {
    if (!file) return;
    setBusy(slot);
    try {
      const dataUrl = await imageFileToDataUrl(file, 1000, 480_000);
      if (slot === "front") setFront(dataUrl);
      else setBack(dataUrl);
      toast.success(`${slot === "front" ? "Front" : "Back"} design added`);
    } catch (err) {
      toast.error("Image upload failed", {
        description: err instanceof Error ? err.message : "Please try another image.",
      });
    } finally {
      setBusy(null);
    }
  }

  function add() {
    if (!front)
      return toast.error("Upload your front design", { description: "The front design image is required." });
    if (!size) return toast.error("Select a size");
    const cleanName = name.trim().toUpperCase();
    if (cleanName.length > 14) return toast.error("Name is too long", { description: "Maximum 14 characters." });
    if (number && !/^\d{1,2}$/.test(number))
      return toast.error("Check the number", { description: "Enter a number between 0 and 99, or leave it empty." });
    const cleanPhone = phone.trim();
    if (cleanPhone && !/^[+\d][\d\s-]{6,17}$/.test(cleanPhone))
      return toast.error("Check the phone number", { description: "Enter a valid phone number, or leave it empty." });

    const designImages = back ? [front, back] : [front];
    const summary = `Own design upload (${back ? "front + back" : "front"})${cleanName ? ` · ${cleanName}` : ""}${number ? ` #${number}` : ""}`;
    addCustomToCart({
      productId: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      size,
      qty,
      custom: {
        name: `Custom Jersey — Your Design${cleanName ? ` (${cleanName}${number ? ` #${number}` : ""})` : ""}`,
        price: unit,
        image: front,
        customization: {
          mode: "upload",
          style: "Customer design",
          customerName: cleanName || undefined,
          number: number || undefined,
          designImages,
          notes: notes.trim() || undefined,
          phone: cleanPhone || undefined,
          summary,
        },
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-6 lg:sticky lg:top-32 lg:self-start">
        <DesignDropzone label="Front design" required image={front} busy={busy === "front"}
          onFile={(f) => onFile("front", f)} onRemove={() => setFront("")} />
        <DesignDropzone label="Back design" image={back} busy={busy === "back"}
          onFile={(f) => onFile("back", f)} onRemove={() => setBack("")} />
        <p className="text-center text-sm text-ink/60">
          Custom jerseys may take {site.customJersey.deliveryDays} to make.
        </p>
      </div>

      <div className="space-y-5 self-start rounded-3xl border border-black/[0.07] bg-white p-6 shadow-card">
        <div>
          <h2 className="text-lg font-black uppercase italic">Already have a design?</h2>
          <p className="mt-1 text-sm text-ink/65">
            Upload the jersey design you like — from a photo, screenshot or file — and we will
            make it for you. Add the back design too if you have one.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="text-sm font-bold">Size *
            <AppSelect className="mt-1.5 w-full" value={size} onValueChange={setSize}
              options={SIZES.map((s) => ({ value: s, label: `Size ${s}` }))} aria-label="Size" />
          </div>
          <label className="block text-sm font-bold">Quantity
            <input type="number" min={1} max={50} className={`${input} mt-1.5`} value={qty}
              onChange={(e) => setQty(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
          <label className="block text-sm font-bold">Name on the back <span className="font-semibold text-ink/50">(optional)</span>
            <input className={`${input} mt-1.5 uppercase`} value={name} maxLength={14}
              onChange={(e) => setName(e.target.value.replace(/[^a-zA-Z .'-]/g, ""))}
              placeholder="e.g. SIAM" />
          </label>
          <label className="block text-sm font-bold">Number <span className="font-semibold text-ink/50">(optional)</span>
            <input className={`${input} mt-1.5`} value={number} inputMode="numeric" maxLength={2}
              onChange={(e) => setNumber(e.target.value.replace(/\D/g, ""))} placeholder="10" />
          </label>
          <label className="block text-sm font-bold sm:col-span-2">Phone <span className="font-semibold text-ink/50">(optional, for design questions)</span>
            <input className={`${input} mt-1.5`} value={phone} inputMode="tel" maxLength={18}
              onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
          </label>
          <label className="block text-sm font-bold sm:col-span-2">Notes <span className="font-semibold text-ink/50">(optional)</span>
            <textarea className={`${input} mt-1.5 min-h-24 resize-y`} value={notes} maxLength={500}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Fabric, sleeve type, collar, deadline, team name — anything we should know" />
          </label>
        </div>

        <div className="space-y-1.5 border-t pt-4 text-sm">
          <p className="flex justify-between"><span>Custom jersey (your design)</span><span>{taka(unit)}</span></p>
          <p className="flex justify-between text-lg font-black italic"><span>Total ({qty} {qty === 1 ? "item" : "items"})</span><span>{taka(total)}</span></p>
          <p className="text-xs text-ink/55">Delivery charge will be added at checkout. Cash on Delivery available.</p>
        </div>

        <button onClick={add}
          className="slash w-full bg-accent py-4 font-display text-base font-black uppercase italic text-white shadow-lift transition hover:bg-accent-dark">
          Add to Cart — {taka(total)}
        </button>
      </div>
    </div>
  );
}
