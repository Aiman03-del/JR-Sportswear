"use client";
import { Toaster as SonnerToaster } from "sonner";
import { CheckCircle2, Info, TriangleAlert, XCircle } from "../icons";

// Sonner toasts styled to the JR Sportswear palette (deep green / red
// accent, rounded, close button). No richColors — brand colours only.
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      closeButton
      gap={10}
      toastOptions={{
        duration: 3500,
        classNames: {
          toast:
            "!rounded-2xl !border !border-black/[0.08] !bg-white !text-ink !shadow-lift !font-sans",
          title: "!text-sm !font-bold",
          description: "!text-[13px] !text-ink/60",
          success: "!border-l-4 !border-l-brand [&_[data-icon]]:!text-brand",
          error: "!border-l-4 !border-l-accent [&_[data-icon]]:!text-accent",
          warning: "!border-l-4 !border-l-gold [&_[data-icon]]:!text-gold",
          info: "!border-l-4 !border-l-brand [&_[data-icon]]:!text-brand",
          actionButton: "!bg-brand !text-white !rounded-lg !font-bold",
          cancelButton: "!bg-sand !text-ink/70 !rounded-lg !font-bold",
          closeButton:
            "!bg-white !border-black/10 !text-ink/50 hover:!text-ink",
        },
      }}
      icons={{
        success: <CheckCircle2 size={18} aria-hidden />,
        error: <XCircle size={18} aria-hidden />,
        warning: <TriangleAlert size={18} aria-hidden />,
        info: <Info size={18} aria-hidden />,
      }}
    />
  );
}
