"use client";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { JerseyPreview } from "./JerseyPreview";
import { UploadDesignForm } from "./UploadDesignForm";
import { COLLARS, JERSEY_STYLES, SIZES } from "./options";
import { AppSelect } from "@/components/ui/app-select";
import { useShop } from "@/lib/store";
import { site } from "@/lib/site";
import { taka } from "@/lib/types";
import { optimizeImage } from "@/lib/image";
import { uploadImage } from "@/lib/api";
import { Eye, Repeat, Trash2 } from "@/components/icons";
import { IconTip } from "@/components/ui/tooltip";

const input =
  "w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-cyan focus:ring-4 focus:ring-cyan/20";

export function CustomJerseyBuilder() {
  const [mode, setMode] = useState<"builder" | "upload">("builder");
  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Custom jersey mode">
        {([
          { id: "builder", label: "Design it here" },
          { id: "upload", label: "Upload your design" },
        ] as const).map((m) => (
          <button key={m.id} role="tab" aria-selected={mode === m.id} onClick={() => setMode(m.id)}
            className={`slash px-6 py-3 text-sm font-extrabold uppercase italic transition ${
              mode === m.id ? "bg-accent text-white shadow-lift" : "bg-white text-ink shadow-card hover:bg-pink-light"
            }`}>
            {m.label}
          </button>
        ))}
      </div>
      {mode === "builder" ? <BuilderForm /> : <UploadDesignForm />}
    </div>
  );
}

function BuilderForm() {
  const { addCustomToCart } = useShop();
  const [side, setSide] = useState<"front" | "back">("back");
  const [styleId, setStyleId] = useState(JERSEY_STYLES[0].id);
  const [collar, setCollar] = useState("round");
  const [name, setName] = useState("");
  const [number, setNumber] = useState("10");
  const [frontText, setFrontText] = useState("");
  const [size, setSize] = useState("L");
  const [qty, setQty] = useState(1);
  const [logoUrl, setLogoUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const style = JERSEY_STYLES.find((s) => s.id === styleId) ?? JERSEY_STYLES[0];
  const unit = site.customJersey.basePrice + (logoUrl ? site.customJersey.logoPrice : 0);
  const total = useMemo(() => unit * qty, [unit, qty]);

  async function onLogo(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const opt = await optimizeImage(file, 512, 0.85);
      try {
        setLogoUrl(await uploadImage(opt.file, "logo"));
      } catch {
        // Customer uploads may be blocked by admin-only storage rules;
        // keep a small optimized data URL so the order still carries it.
        const dataUrl = await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result));
          r.onerror = rej;
          r.readAsDataURL(opt.file);
        });
        setLogoUrl(dataUrl);
      }
      setSide("front");
      toast.success("Logo added", { description: "Your logo is now visible in the front preview." });
    } catch {
      toast.error("Logo upload failed", { description: "Please try again with a different image." });
    } finally {
      setUploading(false);
    }
  }

  function add() {
    const cleanName = name.trim().toUpperCase();
    if (!cleanName) return toast.error("Enter a name", { description: "Enter the name to print on the back of the jersey." });
    if (cleanName.length > 14) return toast.error("Name is too long", { description: "Maximum 14 characters." });
    const n = Number(number);
    if (!/^\d{1,2}$/.test(number) || n < 0 || n > 99)
      return toast.error("Check the number", { description: "Enter a number between 0 and 99." });
    if (!size) return toast.error("Select a size");
    const summary = `${style.label} · ${cleanName} #${number} · ${collar}${logoUrl ? " · Logo" : ""}`;
    addCustomToCart({
      productId: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      size,
      qty,
      custom: {
        name: `Custom Jersey — ${cleanName} #${number}`,
        price: unit,
        image: logoUrl || "/logo.png",
        customization: {
          mode: "builder",
          style: style.label, bodyColor: style.body, sleeveColor: style.sleeve,
          trimColor: style.trim, collar, customerName: cleanName, number,
          frontText: frontText.trim(), logoUrl: logoUrl || undefined, summary,
        },
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="lg:sticky lg:top-32 lg:self-start">
        <div className="speed-lines relative overflow-hidden rounded-3xl bg-brand-dark p-6">
          <div className="halftone pointer-events-none absolute inset-0 opacity-40" aria-hidden />
          <div className="relative">
            <JerseyPreview side={side} design={{ style, collar, customerName: name, number, frontText, logoUrl }} />
            <div className="mt-2 flex justify-center gap-2">
              {(["front", "back"] as const).map((s) => (
                <IconTip key={s} label={s === "front" ? "Show front of jersey" : "Show back of jersey"}>
                  <button onClick={() => setSide(s)} aria-pressed={side === s}
                    aria-label={s === "front" ? "Show front of jersey" : "Show back of jersey"}
                    className={`slash flex items-center gap-1.5 px-5 py-2 text-sm font-extrabold uppercase italic transition ${side === s ? "bg-gold text-ink" : "bg-white/10 text-white hover:bg-white/20"}`}>
                    {s === "front" ? <Eye size={15} aria-hidden /> : <Repeat size={15} aria-hidden />}
                    {s === "front" ? "Front" : "Back"}
                  </button>
                </IconTip>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-sm text-ink/60">
          Custom jerseys may take {site.customJersey.deliveryDays} to make.
        </p>
      </div>

      <div className="space-y-5 rounded-3xl border border-black/[0.07] bg-white p-6 shadow-card">
        <div>
          <p className="mb-2 text-sm font-extrabold uppercase italic">Design / Colour</p>
          <div className="grid grid-cols-4 gap-2">
            {JERSEY_STYLES.map((s) => (
              <button key={s.id} onClick={() => setStyleId(s.id)} aria-pressed={styleId === s.id}
                className={`rounded-xl border-2 p-2 text-[11px] font-bold transition ${styleId === s.id ? "border-accent bg-pink-light" : "border-black/10 hover:border-cyan"}`}>
                <span className="mb-1 flex h-7 overflow-hidden rounded-md">
                  <span className="flex-1" style={{ background: s.body }} />
                  <span className="w-2.5" style={{ background: s.trim }} />
                  <span className="flex-1" style={{ background: s.sleeve }} />
                </span>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-bold">Name on the back *
            <input className={`${input} mt-1.5 uppercase`} value={name} maxLength={14}
              onChange={(e) => { setName(e.target.value.replace(/[^a-zA-Z .'-]/g, "")); setSide("back"); }}
              placeholder="e.g. SIAM" />
          </label>
          <label className="block text-sm font-bold">Number (0–99) *
            <input className={`${input} mt-1.5`} value={number} inputMode="numeric" maxLength={2}
              onChange={(e) => { setNumber(e.target.value.replace(/\D/g, "")); setSide("back"); }} placeholder="10" />
          </label>
          <label className="block text-sm font-bold">Front text / Team name
            <input className={`${input} mt-1.5`} value={frontText} maxLength={18}
              onChange={(e) => setFrontText(e.target.value)} placeholder="JR SPORTSWEAR" />
          </label>
          <div className="text-sm font-bold">Collar
            <AppSelect className="mt-1.5 w-full" value={collar} onValueChange={setCollar}
              options={COLLARS} aria-label="Collar style" />
          </div>
          <div className="text-sm font-bold">Size *
            <AppSelect className="mt-1.5 w-full" value={size} onValueChange={setSize}
              options={SIZES.map((s) => ({ value: s, label: `Size ${s}` }))} aria-label="Size" />
          </div>
          <label className="block text-sm font-bold">Quantity
            <input type="number" min={1} max={50} className={`${input} mt-1.5`} value={qty}
              onChange={(e) => setQty(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
        </div>

        <div className="rounded-2xl bg-cyan-light p-4">
          <p className="text-sm font-extrabold uppercase italic">Your Logo (optional, +{taka(site.customJersey.logoPrice)})</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="slash cursor-pointer bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark">
              {uploading ? "Uploading…" : logoUrl ? "Change Logo" : "Upload Logo"}
              <input type="file" accept="image/*" className="hidden" disabled={uploading}
                onChange={(e) => onLogo(e.target.files?.[0])} />
            </label>
            {logoUrl && (
              <IconTip label="Remove logo">
                <button onClick={() => setLogoUrl("")} aria-label="Remove logo"
                  className="rounded-full border border-black/10 bg-white p-2 text-accent transition hover:bg-red-50">
                  <Trash2 size={16} aria-hidden />
                </button>
              </IconTip>
            )}
          </div>
        </div>

        <div className="space-y-1.5 border-t pt-4 text-sm">
          <p className="flex justify-between"><span>Custom jersey (with name + number)</span><span>{taka(site.customJersey.basePrice)}</span></p>
          {logoUrl && <p className="flex justify-between"><span>Logo print</span><span>{taka(site.customJersey.logoPrice)}</span></p>}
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
