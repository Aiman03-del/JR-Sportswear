"use client";
import { useEffect, useState } from "react";
import { useSiteSettings } from "@/lib/settings";
import { getPublicFaqs, type CustomFaq } from "@/lib/api";
import { site } from "@/lib/site";
import { taka } from "@/lib/types";

/** FAQ page list: auto FAQs generated from admin Settings (delivery,
 *  city, payment numbers, custom jersey, contact) + admin custom FAQs. */
export function FaqList() {
  const { settings } = useSiteSettings();
  const [custom, setCustom] = useState<CustomFaq[]>([]);

  useEffect(() => {
    getPublicFaqs().then(setCustom).catch(() => setCustom([]));
  }, []);

  const paymentParts = ["Cash on Delivery"];
  if (settings.bkashNumber) paymentParts.push(`bKash (${settings.bkashNumber})`);
  else paymentParts.push("bKash");
  if (settings.nagadNumber) paymentParts.push(`Nagad (${settings.nagadNumber})`);

  const contactParts = [
    settings.phone && `Call: ${settings.phone}`,
    settings.whatsappNumber && `WhatsApp: ${settings.whatsappNumber}`,
    settings.email && `Email: ${settings.email}`,
    (settings.shopLocation || settings.address) &&
      `Shop: ${[settings.shopLocation, settings.address].filter(Boolean).join(", ")}`,
    settings.openingHours && `Hours: ${settings.openingHours}`,
  ].filter(Boolean) as string[];

  const auto: Array<{ q: string; a: string }> = [
    {
      q: "How do I order?",
      a: "Pick your jersey and size, add it to the cart and check out with your name, mobile number and address. We call to confirm, then dispatch. No advance payment needed for cash on delivery.",
    },
    {
      q: "What are the delivery charges and times?",
      a: `Inside ${settings.city} ${taka(settings.deliveryInsideDhaka)}, outside ${settings.city} ${taka(settings.deliveryOutsideDhaka)}. Delivery usually takes ${settings.deliveryDays} anywhere in Bangladesh.`,
    },
    {
      q: "Which payment methods do you accept?",
      a: `${paymentParts.join(", ")}. For mobile banking, place the order first and we will confirm the number on the confirmation call.`,
    },
    {
      q: "Can I order a custom jersey with my name and number?",
      a: `Yes! Build yours on the Custom Jersey page — name and number included from ${taka(site.customJersey.basePrice)}${site.customJersey.logoPrice ? `, your own logo +${taka(site.customJersey.logoPrice)}` : ""}. Custom jerseys take ${site.customJersey.deliveryDays} to make.`,
    },
    {
      q: "What if the size doesn't fit?",
      a: "Unused jerseys can be exchanged for another size within 7 days of delivery. Keep the packaging intact and message us with your order code.",
    },
    {
      q: "How do I choose my size?",
      a: "M = chest 38in, L = 40in, XL = 42in, XXL = 44in. Player-version jerseys have a slim athletic fit — if you prefer a relaxed fit, take one size up.",
    },
    ...(contactParts.length
      ? [{ q: "How can I contact the shop?", a: contactParts.join(" · ") }]
      : []),
  ];

  // Auto FAQs first, then admin custom FAQs (skip exact duplicates).
  const seen = new Set(auto.map((f) => f.q.trim().toLowerCase()));
  const all = [
    ...auto,
    ...custom
      .filter((f) => f.question.trim() && f.answer.trim() && !seen.has(f.question.trim().toLowerCase()))
      .map((f) => ({ q: f.question, a: f.answer })),
  ];

  return (
    <>
      {all.map((f, i) => (
        <section key={`${i}-${f.q}`} className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-card">
          <h2>{f.q}</h2>
          <p className="mt-2 whitespace-pre-line">{f.a}</p>
        </section>
      ))}
    </>
  );
}
