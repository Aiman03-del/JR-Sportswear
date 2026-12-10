"use client";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { JerseyPreview } from "./JerseyPreview";
import { COLLARS, JERSEY_STYLES, SIZES } from "./options";
import { AppSelect } from "@/components/ui/app-select";
import { useShop } from "@/lib/store";
import { site } from "@/lib/site";
import { taka } from "@/lib/types";
import { optimizeImage } from "@/lib/image";
import { uploadImage } from "@/lib/api";

const input =
  "w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-cyan focus:ring-4 focus:ring-cyan/20";

export function CustomJerseyBuilder() {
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
      toast.success("Logo added", { description: "Front preview-তে logo দেখা যাচ্ছে।" });
    } catch {
      toast.error("Logo upload failed", { description: "অন্য ছবি দিয়ে আবার চেষ্টা করুন।" });
    } finally {
      setUploading(false);
    }
  }

  function add() {
    const cleanName = name.trim().toUpperCase();
    if (!cleanName) return toast.error("নাম দিন", { description: "জার্সির পেছনে ছাপানোর নাম লিখুন।" });
    if (cleanName.length > 14) return toast.error("নাম বেশি লম্বা", { description: "সর্বোচ্চ 14 অক্ষর।" });
    const n = Number(number);
    if (!/^\d{1,2}$/.test(number) || n < 0 || n > 99)
      return toast.error("নম্বর ঠিক করুন", { description: "0–99 এর মধ্যে নম্বর দিন।" });
    if (!size) return toast.error("সাইজ বেছে নিন");
    const summary = `${style.label} · ${cleanName} #${number} · ${collar}${logoUrl ? " · Logo" : ""}`;
    addCustomToCart({
      productId: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      size,
      qty,
      custom: {
        name: `Custom Jersey — ${cleanName} #${number}`,
        price: unit,
        image: logoUrl || "/logo.jpg",
        customization: {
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
                <button key={s} onClick={() => setSide(s)}
                  className={`slash px-6 py-2 text-sm font-extrabold uppercase italic transition ${side === s ? "bg-gold text-ink" : "bg-white/10 text-white hover:bg-white/20"}`}>
                  {s === "front" ? "সামনে" : "পেছনে"}
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-sm text-ink/60">
          কাস্টম জার্সি তৈরি হতে {site.customJersey.deliveryDays} সময় লাগতে পারে।
        </p>
      </div>

      <div className="space-y-5 rounded-3xl border border-black/[0.07] bg-white p-6 shadow-card">
        <div>
          <p className="mb-2 text-sm font-extrabold uppercase italic">ডিজাইন / রঙ</p>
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
          <label className="block text-sm font-bold">পেছনের নাম *
            <input className={`${input} mt-1.5 uppercase`} value={name} maxLength={14}
              onChange={(e) => { setName(e.target.value.replace(/[^a-zA-Z .'-]/g, "")); setSide("back"); }}
              placeholder="যেমন: SIAM" />
          </label>
          <label className="block text-sm font-bold">নম্বর (0–99) *
            <input className={`${input} mt-1.5`} value={number} inputMode="numeric" maxLength={2}
              onChange={(e) => { setNumber(e.target.value.replace(/\D/g, "")); setSide("back"); }} placeholder="10" />
          </label>
          <label className="block text-sm font-bold">সামনের লেখা / টিমের নাম
            <input className={`${input} mt-1.5`} value={frontText} maxLength={18}
              onChange={(e) => setFrontText(e.target.value)} placeholder="JR SPORTSWEAR" />
          </label>
          <div className="text-sm font-bold">কলার
            <AppSelect className="mt-1.5 w-full" value={collar} onValueChange={setCollar}
              options={COLLARS} aria-label="Collar style" />
          </div>
          <div className="text-sm font-bold">সাইজ *
            <AppSelect className="mt-1.5 w-full" value={size} onValueChange={setSize}
              options={SIZES.map((s) => ({ value: s, label: `Size ${s}` }))} aria-label="Size" />
          </div>
          <label className="block text-sm font-bold">পরিমাণ
            <input type="number" min={1} max={50} className={`${input} mt-1.5`} value={qty}
              onChange={(e) => setQty(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
        </div>

        <div className="rounded-2xl bg-cyan-light p-4">
          <p className="text-sm font-extrabold uppercase italic">নিজের Logo (ঐচ্ছিক, +{taka(site.customJersey.logoPrice)})</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label className="slash cursor-pointer bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark">
              {uploading ? "Upload হচ্ছে…" : logoUrl ? "Logo বদলান" : "Logo Upload করুন"}
              <input type="file" accept="image/*" className="hidden" disabled={uploading}
                onChange={(e) => onLogo(e.target.files?.[0])} />
            </label>
            {logoUrl && (
              <button onClick={() => setLogoUrl("")} className="text-sm font-bold text-accent hover:underline">
                Logo বাদ দিন
              </button>
            )}
          </div>
        </div>

        <div className="space-y-1.5 border-t pt-4 text-sm">
          <p className="flex justify-between"><span>কাস্টম জার্সি (নাম+নম্বরসহ)</span><span>{taka(site.customJersey.basePrice)}</span></p>
          {logoUrl && <p className="flex justify-between"><span>Logo ছাপা</span><span>{taka(site.customJersey.logoPrice)}</span></p>}
          <p className="flex justify-between text-lg font-black italic"><span>মোট ({qty}টি)</span><span>{taka(total)}</span></p>
          <p className="text-xs text-ink/55">ডেলিভারি চার্জ checkout-এ যোগ হবে। Cash on Delivery available।</p>
        </div>

        <button onClick={add}
          className="slash w-full bg-accent py-4 font-display text-base font-black uppercase italic text-white shadow-lift transition hover:bg-accent-dark">
          কার্টে যোগ করুন — {taka(total)}
        </button>
      </div>
    </div>
  );
}
