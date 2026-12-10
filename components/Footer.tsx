"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FacebookIcon, InstagramIcon, MapPin, YoutubeIcon } from "./icons";
import Logo from "./Logo";
import { CATEGORIES } from "@/lib/site";
import { useSiteSettings } from "@/lib/settings";

export default function Footer() {
  const { settings } = useSiteSettings();
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="mt-16 bg-brand-dark text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo href={null} />
          <p className="mt-3 text-sm leading-relaxed">{settings.storeName} — premium football jerseys in Bangladesh: club, national team and retro classics, with cash on delivery.</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-white">Contact</p>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li className="flex gap-2"><MapPin size={16} className="shrink-0" /> {settings.address}</li>
            <li><a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`} className="hover:text-white">{settings.phone}</a></li>
            <li><a href={`mailto:${settings.email}`} className="hover:text-white">{settings.email}</a></li>
          </ul>
          {(settings.facebookUrl || settings.instagramUrl || settings.youtubeUrl) && (
            <div className="mt-4 flex gap-2.5">
              {settings.facebookUrl && (
                <a href={settings.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook"
                  className="rounded-full bg-white/10 p-2.5 transition hover:bg-accent hover:text-white">
                  <FacebookIcon size={15} />
                </a>
              )}
              {settings.instagramUrl && (
                <a href={settings.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram"
                  className="rounded-full bg-white/10 p-2.5 transition hover:bg-accent hover:text-white">
                  <InstagramIcon size={15} />
                </a>
              )}
              {settings.youtubeUrl && (
                <a href={settings.youtubeUrl} target="_blank" rel="noreferrer" aria-label="YouTube"
                  className="rounded-full bg-white/10 p-2.5 transition hover:bg-accent hover:text-white">
                  <YoutubeIcon size={15} />
                </a>
              )}
            </div>
          )}
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-white">Company</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["About Us", "/about"],
              ["Contact", "/contact"],
              ["FAQ", "/faq"],
              ["Shipping & Returns", "/shipping-and-returns"],
              ["Privacy Policy", "/privacy-policy"],
              ["Terms & Conditions", "/terms"],
            ].map(([label, href]) => (
              <li key={href}><Link href={href} className="hover:text-white">{label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-white">Account</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/track" className="hover:text-white">Order Tracking</Link></li>
            <li><Link href="/shop" className="hover:text-white">Shop All</Link></li>
            {CATEGORIES.map((c) => (
              <li key={c.slug}><Link href={`/category/${c.slug}`} className="hover:text-white">{c.name}</Link></li>
            ))}
            <li><Link href="/wishlist" className="hover:text-white">My Wishlist</Link></li>
            <li><Link href="/cart" className="hover:text-white">My Cart</Link></li>
            <li><Link href="/checkout" className="hover:text-white">Checkout</Link></li>
            <li><Link href="/login" className="hover:text-white">Login</Link></li>
            <li><Link href="/signup" className="hover:text-white">Create Account</Link></li>
            <li><Link href="/account" className="hover:text-white">My Account</Link></li>
            <li><Link href="/account/orders" className="hover:text-white">My Orders</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} {settings.storeName}. All rights reserved.
      </div>
    </footer>
  );
}
