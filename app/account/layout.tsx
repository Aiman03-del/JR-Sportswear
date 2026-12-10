import type { Metadata } from "next";
import type { ReactNode } from "react";
import AccountShellLayout from "@/components/account/AccountShell";

export const metadata: Metadata = {
  title: "My Account | JR Sportswear",
  description: "Your JR Sportswear account, orders and settings.",
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <AccountShellLayout>{children}</AccountShellLayout>;
}
