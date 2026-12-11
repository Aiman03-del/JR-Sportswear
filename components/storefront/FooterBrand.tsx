"use client";
import { Clock, FacebookIcon, InstagramIcon, Mail, MapPin, Phone, WhatsappIcon, YoutubeIcon } from "../icons";
import Logo from "../Logo";
import { useSiteSettings } from "@/lib/settings";
import { IconTip } from "@/components/ui/tooltip";

// Footer brand block: logo, tagline, contact info, social links.
export function FooterBrand() {
  const { settings } = useSiteSettings();
  const socials = [
    { url: settings.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { url: settings.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { url: settings.youtubeUrl, label: "YouTube", Icon: YoutubeIcon },
  ].filter((s) => s.url);
  return (
    <div>
      <Logo href={null} />
      <p className="mt-4 max-w-xs text-sm leading-relaxed">
        Club, national team and retro jerseys — player-version quality,
        honest prices, cash on delivery all over Bangladesh.
      </p>
      <ul className="mt-5 space-y-2.5 text-sm">
        {settings.address && (
          <li className="flex items-start gap-2.5">
            <MapPin size={16} className="mt-0.5 shrink-0 text-gold" aria-hidden />
            <span>{settings.address}</span>
          </li>
        )}
        {settings.phone && (
          <li>
            <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`} className="flex items-center gap-2.5 transition hover:text-gold">
              <Phone size={16} className="shrink-0 text-gold" aria-hidden /> {settings.phone}
            </a>
          </li>
        )}
        {settings.whatsappNumber && (
          <li>
            <a href={`https://wa.me/${settings.whatsappNumber.replace(/[^\d]/g, "").replace(/^0/, "880")}`}
              target="_blank" rel="noreferrer" className="flex items-center gap-2.5 transition hover:text-gold">
              <WhatsappIcon size={16} className="shrink-0 text-gold" aria-hidden /> WhatsApp: {settings.whatsappNumber}
            </a>
          </li>
        )}
        {settings.openingHours && (
          <li className="flex items-center gap-2.5">
            <Clock size={16} className="shrink-0 text-gold" aria-hidden /> {settings.openingHours}
          </li>
        )}
        {(settings.shopLocation || settings.mapUrl) && (
          <li className="flex items-start gap-2.5">
            <MapPin size={16} className="mt-0.5 shrink-0 text-gold" aria-hidden />
            {settings.mapUrl ? (
              <a href={settings.mapUrl} target="_blank" rel="noreferrer" className="transition hover:text-gold">
                {settings.shopLocation || "View on Google Maps"}
              </a>
            ) : <span>{settings.shopLocation}</span>}
          </li>
        )}
        {settings.email && (
          <li>
            <a href={`mailto:${settings.email}`} className="flex items-center gap-2.5 transition hover:text-gold">
              <Mail size={16} className="shrink-0 text-gold" aria-hidden /> {settings.email}
            </a>
          </li>
        )}
      </ul>
      {socials.length > 0 && (
        <div className="mt-5 flex gap-2.5">
          {socials.map(({ url, label, Icon }) => (
            <IconTip key={label} label={label}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              aria-label={label}
              className="rounded-full bg-white/10 p-2.5 transition hover:bg-accent hover:text-white"
            >
              <Icon size={15} aria-hidden />
            </a>
            </IconTip>
          ))}
        </div>
      )}
    </div>
  );
}
export default FooterBrand;
