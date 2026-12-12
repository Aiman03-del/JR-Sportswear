import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Track Your Order | JR Sportswear",
  description: "Track your JR Sportswear order with your order code and mobile number.",
  alternates: { canonical: "/track" },
  openGraph: { url: "/track" },
};

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
