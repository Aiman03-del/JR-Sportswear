"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin } from "lucide-react";
import Logo from "./Logo";

export default function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="mt-16 bg-brand-dark text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo href={null} />
          <p className="mt-3 text-sm leading-relaxed">JR Sportswear — premium football jerseys in Bangladesh: club, national team and retro classics, with cash on delivery.</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-white">Contact</p>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li className="flex gap-2"><MapPin size={16} className="shrink-0" /> Bangladesh — delivery all over the country</li>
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
            <li><Link href="/login" className="hover:text-white">Login</Link></li>
            <li><Link href="/signup" className="hover:text-white">Create Account</Link></li>
            <li><Link href="/account" className="hover:text-white">My Account</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} JR Sportswear. All rights reserved.
      </div>
    </footer>
  );
}
