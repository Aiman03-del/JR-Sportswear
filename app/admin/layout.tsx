import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminShellLayout from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "Admin Panel | JR Sportswear",
  description: "JR Sportswear store admin — products, orders and settings.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShellLayout>{children}</AdminShellLayout>;
}
