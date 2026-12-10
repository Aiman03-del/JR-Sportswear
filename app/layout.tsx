import type { Metadata } from "next";
import "./globals.css";
import { ShopProvider } from "@/lib/store";
import { AuthProvider } from "@/lib/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import { MotionProvider } from "@/components/motion";

export const metadata: Metadata = {
  title: "JR Sportswear — Premium Football Jerseys in Bangladesh",
  description: "Shop premium club, national team and retro football jerseys in Bangladesh. Cash on delivery, bKash payment, delivery all over the country.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MotionProvider><AuthProvider><ShopProvider>
          <Header />
          <main className="min-h-[60vh]">{children}</main>
          <Footer />
          <CartDrawer />
        </ShopProvider></AuthProvider></MotionProvider>
      </body>
    </html>
  );
}
