"use client";
import { Mail, MapPin, PackageSearch, Phone } from "./icons";
import { useSiteSettings } from "@/lib/settings";

export default function ContactCards() {
  const { settings } = useSiteSettings();
  const cards = [
    {
      icon: Phone,
      title: "Call / WhatsApp",
      value: settings.phone,
      href: `tel:${settings.phone.replace(/[^+\d]/g, "")}`,
    },
    { icon: Mail, title: "Email", value: settings.email, href: `mailto:${settings.email}` },
    { icon: MapPin, title: "Delivery Area", value: settings.address, href: "/shipping-and-returns" },
    { icon: PackageSearch, title: "Track an Order", value: "Order code + mobile number", href: "/track" },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cards.map(({ icon: Icon, title, value, href }) => (
        <a
          key={title}
          href={href}
          className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-card transition hover:shadow-lift"
        >
          <span className="inline-block rounded-xl bg-brand-light p-2.5 text-brand">
            <Icon size={20} />
          </span>
          <span className="mt-3 block font-display font-extrabold text-ink">{title}</span>
          <span className="mt-1 block text-sm">{value}</span>
        </a>
      ))}
    </div>
  );
}
