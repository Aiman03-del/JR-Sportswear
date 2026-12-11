"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  FacebookIcon, ImageIcon, InstagramIcon, Loader2, Save, Trash2, Upload, YoutubeIcon,
} from "../../../components/icons";
import {
  defaultSiteSettings, updateSiteSettings, uploadSiteLogo, type SiteSettings,
} from "@/lib/api";
import { useSiteSettings } from "@/lib/settings";
import { formatBytes, optimizeImage } from "@/lib/image";
import {
  btnBrand, Card, CardHeader, ErrorBanner, Field, inputCls, PageHeader,
} from "@/components/admin/ui";

export default function AdminSettingsPage() {
  const { settings, settingsLoading, setSettings } = useSiteSettings();
  const [form, setForm] = useState<SiteSettings>(defaultSiteSettings);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!settingsLoading) setForm(settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsLoading]);

  const set = (patch: Partial<SiteSettings>) => setForm((f) => ({ ...f, ...patch }));

  const onLogoFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadingLogo(true);
    setError("");
    try {
      const optimized = await optimizeImage(file, 512, 0.9);
      const url = await uploadSiteLogo(optimized.file);
      set({ logoUrl: url });
      toast.success("Logo uploaded", {
        description: `${formatBytes(optimized.originalSize)} → ${formatBytes(optimized.optimizedSize)}. Save settings to publish it.`,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Logo upload failed.";
      setError(msg);
      toast.error("Logo upload failed", { description: msg });
    } finally {
      setUploadingLogo(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const saved = await updateSiteSettings(form);
      setForm(saved);
      setSettings(saved);
      toast.success("Settings saved", {
        description: "Your storefront now shows the updated details.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save settings.";
      setError(msg);
      toast.error("Could not save settings", { description: msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Your store details — name, contact, delivery charges and logo. Changes appear on the storefront as soon as you save."
      />
      {error && <div className="mt-5"><ErrorBanner message={error} /></div>}

      <form onSubmit={save} className="mt-6 space-y-6">
        <div className="grid items-start gap-6 xl:grid-cols-2">
          {/* Store identity */}
          <Card className="overflow-hidden">
            <CardHeader title="Store" subtitle="Shown in the header, footer and contact page" />
            <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
              <Field label="Store name">
                <input required className={inputCls} value={form.storeName}
                  onChange={(e) => set({ storeName: e.target.value })} placeholder="JR Sportswear" />
              </Field>
              <Field label="Tagline">
                <input className={inputCls} value={form.tagline}
                  onChange={(e) => set({ tagline: e.target.value })}
                  placeholder="Premium jerseys, honest prices" />
              </Field>
              <Field label="Announcement bar text" className="sm:col-span-2"
                hint="Scrolling message at the very top of the storefront.">
                <input className={inputCls} value={form.announcement}
                  onChange={(e) => set({ announcement: e.target.value })}
                  placeholder="Cash on delivery all over Bangladesh" />
              </Field>
              <Field label="Contact phone (Call / WhatsApp)">
                <input className={inputCls} value={form.phone} inputMode="tel"
                  onChange={(e) => set({ phone: e.target.value })} placeholder="+880 1XXX-XXXXXX" />
              </Field>
              <Field label="Contact email">
                <input type="email" className={inputCls} value={form.email}
                  onChange={(e) => set({ email: e.target.value })} placeholder="hello@example.com" />
              </Field>
              <Field label="Address / delivery area" className="sm:col-span-2">
                <input className={inputCls} value={form.address}
                  onChange={(e) => set({ address: e.target.value })}
                  placeholder="Bangladesh — delivery all over the country" />
              </Field>
              <Field label="WhatsApp number" hint="Shown in the footer, contact page and chat.">
                <input className={inputCls} value={form.whatsappNumber} inputMode="tel"
                  onChange={(e) => set({ whatsappNumber: e.target.value })} placeholder="01XXX-XXXXXX" />
              </Field>
              <Field label="Opening hours" hint="For example: Every day 10am – 10pm">
                <input className={inputCls} value={form.openingHours}
                  onChange={(e) => set({ openingHours: e.target.value })} placeholder="Every day 10am – 10pm" />
              </Field>
              <Field label="Shop city" hint="Delivery labels everywhere will update based on this city (Inside/Outside).">
                <input className={inputCls} value={form.city}
                  onChange={(e) => set({ city: e.target.value })} placeholder="Chattogram" />
              </Field>
              <Field label="Shop location / area">
                <input className={inputCls} value={form.shopLocation}
                  onChange={(e) => set({ shopLocation: e.target.value })} placeholder="Chattogram, Bangladesh" />
              </Field>
              <Field label="Google Maps link" hint="Paste your shop's Google Maps link.">
                <input type="url" className={inputCls} value={form.mapUrl}
                  onChange={(e) => set({ mapUrl: e.target.value })} placeholder="https://maps.google.com/…" />
              </Field>
              <Field label="bKash number (Personal/Merchant)" hint="Customers will see this when they choose bKash at checkout.">
                <input className={inputCls} value={form.bkashNumber} inputMode="tel"
                  onChange={(e) => set({ bkashNumber: e.target.value })} placeholder="01XXX-XXXXXX" />
              </Field>
              <Field label="Nagad number" hint="Shown at checkout and in the footer.">
                <input className={inputCls} value={form.nagadNumber} inputMode="tel"
                  onChange={(e) => set({ nagadNumber: e.target.value })} placeholder="01XXX-XXXXXX" />
              </Field>
            </div>
          </Card>

          <div className="space-y-6">
            {/* Delivery */}
            <Card className="overflow-hidden">
              <CardHeader title="Delivery" subtitle="Charges used at checkout" />
              <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
                <Field label={`Inside ${form.city || "Dhaka"} charge (Tk)`}>
                  <input type="number" min={0} required className={inputCls}
                    value={form.deliveryInsideDhaka}
                    onChange={(e) => set({ deliveryInsideDhaka: Number(e.target.value) })} />
                </Field>
                <Field label={`Outside ${form.city || "Dhaka"} charge (Tk)`}>
                  <input type="number" min={0} required className={inputCls}
                    value={form.deliveryOutsideDhaka}
                    onChange={(e) => set({ deliveryOutsideDhaka: Number(e.target.value) })} />
                </Field>
                <Field label="Delivery time note" className="sm:col-span-2">
                  <input className={inputCls} value={form.deliveryDays}
                    onChange={(e) => set({ deliveryDays: e.target.value })}
                    placeholder="2–4 working days" />
                </Field>
              </div>
            </Card>

            {/* Social links */}
            <Card className="overflow-hidden">
              <CardHeader title="Social Links" subtitle="Shown in the footer — leave blank to hide" />
              <div className="space-y-5 px-5 py-5">
                <Field label="Facebook page URL">
                  <span className="relative block">
                    <FacebookIcon size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" />
                    <input type="url" className={`${inputCls} pl-10`} value={form.facebookUrl}
                      onChange={(e) => set({ facebookUrl: e.target.value })}
                      placeholder="https://facebook.com/yourpage" />
                  </span>
                </Field>
                <Field label="Instagram URL">
                  <span className="relative block">
                    <InstagramIcon size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" />
                    <input type="url" className={`${inputCls} pl-10`} value={form.instagramUrl}
                      onChange={(e) => set({ instagramUrl: e.target.value })}
                      placeholder="https://instagram.com/yourpage" />
                  </span>
                </Field>
                <Field label="YouTube channel URL">
                  <span className="relative block">
                    <YoutubeIcon size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" />
                    <input type="url" className={`${inputCls} pl-10`} value={form.youtubeUrl}
                      onChange={(e) => set({ youtubeUrl: e.target.value })}
                      placeholder="https://youtube.com/@yourchannel" />
                  </span>
                </Field>
              </div>
            </Card>
          </div>
        </div>

        {/* Logo */}
        <Card className="overflow-hidden">
          <CardHeader title="Logo" subtitle="Replaces the text logo in the header, footer and admin panel" />
          <div className="flex flex-wrap items-center gap-5 px-5 py-5">
            <span className="flex h-20 w-40 items-center justify-center rounded-2xl border border-dashed border-black/15 bg-brand px-3">
              {form.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logoUrl} alt="Store logo preview" className="max-h-16 w-auto object-contain" />
              ) : (
                <span className="flex items-center gap-2 text-sm font-semibold text-white/80">
                  <ImageIcon size={18} aria-hidden /> Text logo
                </span>
              )}
            </span>
            <div className="min-w-56 flex-1">
              <div className="flex flex-wrap gap-2.5">
                <label className={`${btnBrand} cursor-pointer`}>
                  {uploadingLogo
                    ? <><Loader2 size={16} className="animate-spin" aria-hidden /> Uploading…</>
                    : <><Upload size={16} aria-hidden /> Upload logo</>}
                  <input type="file" accept="image/*" className="sr-only" disabled={uploadingLogo}
                    onChange={(e) => { onLogoFile(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {form.logoUrl && (
                  <button type="button" onClick={() => set({ logoUrl: "" })}
                    className="inline-flex items-center gap-2 rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm font-semibold text-accent shadow-sm transition hover:border-accent/40">
                    <Trash2 size={15} aria-hidden /> Remove logo
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-ink/50">
                PNG with a transparent background looks best. The image is resized and compressed
                automatically before upload. Remember to save settings after uploading.
              </p>
            </div>
          </div>
        </Card>

        <div className="sticky bottom-4 flex justify-end">
          <button type="submit" disabled={saving || settingsLoading}
            className="inline-flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2 break-words rounded-xl bg-accent px-5 py-3 text-center text-sm font-bold leading-snug text-white shadow-lift transition hover:bg-accent-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30 disabled:opacity-60 sm:px-6">
            {saving
              ? <><Loader2 size={16} className="animate-spin" aria-hidden /> Saving…</>
              : <><Save size={16} aria-hidden /> Save Settings</>}
          </button>
        </div>
      </form>
    </>
  );
}
