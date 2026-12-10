"use client";
import { useSiteSettings } from "@/lib/settings";
import { taka } from "@/lib/types";

/** Delivery charges from admin Settings — city name is dynamic. */
export function DeliveryChargesList() {
  const { settings } = useSiteSettings();
  return (
    <ul>
      <li>Inside {settings.city}: {taka(settings.deliveryInsideDhaka)}</li>
      <li>Outside {settings.city}: {taka(settings.deliveryOutsideDhaka)}</li>
      <li>Delivery usually takes {settings.deliveryDays}, anywhere in Bangladesh.</li>
    </ul>
  );
}

export function deliveryAnswer(settings: {
  city: string; deliveryInsideDhaka: number; deliveryOutsideDhaka: number; deliveryDays: string;
}) {
  return `Inside ${settings.city} ${taka(settings.deliveryInsideDhaka)}, outside ${settings.city} ${taka(settings.deliveryOutsideDhaka)}. Delivery usually takes ${settings.deliveryDays} anywhere in Bangladesh.`;
}

/** FAQ answer with the delivery one generated from settings. */
export function FaqAnswer({ q, a }: { q: string; a: string }) {
  const { settings } = useSiteSettings();
  return <>{q.toLowerCase().includes("delivery charges") ? deliveryAnswer(settings) : a}</>;
}
