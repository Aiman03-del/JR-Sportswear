import type { Metadata } from "next";
import "./globals.css";
import { ShopProvider } from "@/lib/store";
import { AuthProvider } from "@/lib/auth";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import { ChatWidget } from "@/components/storefront/chat/ChatWidget";
import { MotionProvider } from "@/components/motion";
import { site } from "@/lib/site";
import { Toaster } from "@/components/ui/sonner";
import { Suspense } from "react";
import { TopProgressBar } from "@/components/ui/top-progress-bar";
import { SiteSettingsProvider } from "@/lib/settings";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — Premium Football Jerseys in Bangladesh`,
    template: `%s`,
  },
  description: site.description,
  openGraph: {
    title: `${site.name} — Premium Football Jerseys in Bangladesh`,
    description: site.description,
    url: site.url,
    siteName: site.name,
    type: "website",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "JR Sportswear" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — Premium Football Jerseys in Bangladesh`,
    description: site.description,
    images: ["/og-image.jpg"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MotionProvider><AuthProvider><SiteSettingsProvider><ShopProvider><TooltipProvider delayDuration={300} skipDelayDuration={150}>
          <Suspense fallback={null}><TopProgressBar /></Suspense>
          <Header />
          <main className="min-h-[60vh]">{children}</main>
          <Footer />
          <CartDrawer />
          <Suspense fallback={null}><ChatWidget /></Suspense>
          <Toaster />
        </TooltipProvider></ShopProvider></SiteSettingsProvider></AuthProvider></MotionProvider>
      </body>
    </html>
  );
}
