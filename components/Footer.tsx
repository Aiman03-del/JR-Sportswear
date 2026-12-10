"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Facebook, Instagram, Mail, MapPin, Phone, Youtube } from "lucide-react";

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="mt-16 bg-brand-dark text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-xl font-extrabold text-white">KitCorner <span className="text-red-300">BD</span></p>
          <p className="mt-3 text-sm leading-relaxed">Bangladesh&apos;s home for premium football jerseys — club, national team and retro classic jerseys — premium quality, cash on delivery.</p>
          <div className="mt-4 flex gap-2">
            {[Facebook, Instagram, Youtube].map((Icon, i) => (
              <a key={i} href="#" aria-label="Social link" className="rounded-full bg-white/10 p-2 transition hover:bg-accent"><Icon size={17} /></a>
            ))}
          </div>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-white">Contact</p>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li className="flex gap-2"><MapPin size={16} className="shrink-0" /> Chattogram, Bangladesh</li>
            <li className="flex gap-2"><Phone size={16} className="shrink-0" /> +880 1XXX-XXXXXX</li>
            <li className="flex gap-2"><Mail size={16} className="shrink-0" /> support@kitcorner.example</li>
          </ul>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-white">Company</p>
          <ul className="mt-3 space-y-2 text-sm">
            {["About Us", "Blog", "Terms & Conditions", "Privacy Policy", "Shipping Policy", "Return & Refund Policy", "FAQ"].map((x) => (
              <li key={x}><a href="#" className="hover:text-white">{x}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-white">Account</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/track" className="hover:text-white">Order Tracking</Link></li>
            <li><Link href="/?wishlist=1#shop" className="hover:text-white">My Wishlist</Link></li>
            <li><Link href="/checkout" className="hover:text-white">Checkout</Link></li>
            <li><Link href="/admin" className="hover:text-white">Admin Panel</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} KitCorner BD — demo template. Replace brand, links and contact details with your own.
      </div>
    </footer>
  );
}
