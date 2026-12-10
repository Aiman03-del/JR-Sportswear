"use client";
import { Clock, Mail, MapPin, PackageSearch, Phone, WhatsappIcon } from "./icons";
import { useSiteSettings } from "@/lib/settings";

const digits = (s: string) => s.replace(/[^+\d]/g, "");
const waLink = (s: string) => `https://wa.me/${digits(s).replace(/^\+/, "").replace(/^0/, "880")}`;

/** Contact cards from admin Settings; empty values are hidden, never fake. */
export default function ContactCards() {
  const { settings } = useSiteSettings();
  const cards = [
    settings.phone && { icon: Phone, title: "Call Us", value: settings.phone, href: `tel:${digits(settings.phone)}` },
    settings.whatsappNumber && { icon: WhatsappIcon, title: "WhatsApp", value: settings.whatsappNumber, href: waLink(settings.whatsappNumber) },
    settings.email && { icon: Mail, title: "Email", value: settings.email, href: `mailto:${settings.email}` },
    (settings.shopLocation || settings.address) && {
      icon: MapPin, title: settings.shopLocation ? "Shop Location" : "Delivery Area",
      value: [settings.shopLocation, settings.address].filter(Boolean).join(" · "),
      href: settings.mapUrl || "/shipping-and-returns",
    },
    settings.openingHours && { icon: Clock, title: "Opening Hours", value: settings.openingHours, href: "/contact" },
    (settings.bkashNumber || settings.nagadNumber) && {
      icon: Phone, title: "bKash / Nagad",
      value: [settings.bkashNumber && `bKash: ${settings.bkashNumber}`, settings.nagadNumber && `Nagad: ${settings.nagadNumber}`].filter(Boolean).join(" · "),
      href: "/contact",
    },
    { icon: PackageSearch, title: "Track an Order", value: "Order code + mobile number", href: "/track" },
  ].filter(Boolean) as Array<{ icon: typeof Phone; title: string; value: string; href: string }>;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cards.map(({ icon: Icon, title, value, href }) => (
        <a key={title} href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
          className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-card transition hover:shadow-lift">
          <span className="inline-block rounded-xl bg-cyan-light p-2.5 text-cyan-dark"><Icon size={20} /></span>
          <span className="mt-3 block font-display font-extrabold text-ink">{title}</span>
          <span className="mt-1 block break-words text-sm">{value}</span>
        </a>
      ))}
    </div>
  );
}
