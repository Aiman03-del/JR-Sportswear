import type { Metadata } from "next";
import Script from "next/script";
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
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  openGraph: {
    title: `${site.name} — Premium Football Jerseys in Bangladesh`,
    description: site.description,
    url: site.url,
    siteName: site.name,
    type: "website",
    locale: "en_BD",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "JR Sportswear" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — Premium Football Jerseys in Bangladesh`,
    description: site.description,
    images: ["/og-image.jpg"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${site.url}/#organization`,
      name: site.name,
      url: site.url,
      logo: `${site.url}/logo.png`,
      description: site.description,
      areaServed: "BD",
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      name: site.name,
      url: site.url,
      inLanguage: "en",
      publisher: { "@id": `${site.url}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${site.url}/shop?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-9P296XE6X6" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-9P296XE6X6');`}
        </Script>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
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
