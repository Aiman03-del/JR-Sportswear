"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChatPanel } from "./ChatPanel";
import { IconTip } from "@/components/ui/tooltip";
import { announceOverlay, useCloseOnOtherOverlay, useEscapeClose } from "@/lib/overlay";

/** Floating customer chat button (hidden in admin). */
export function ChatWidget() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(() => searchParams?.get("chat") === "1");
  // One overlay at a time: opening chat closes menu/dropdowns/cart and
  // vice versa; route change and Escape also close the panel.
  useCloseOnOtherOverlay("chat", () => setOpen(false));
  useEscapeClose(open, () => setOpen(false));
  useEffect(() => { setOpen(false); }, [pathname]);
  if (pathname?.startsWith("/admin")) return null;
  return (
    <>
      <AnimatePresence>{open && <ChatPanel onClose={() => setOpen(false)} />}</AnimatePresence>
      <IconTip label={open ? "Close JR Assistant" : "Ask JR — chat with the JR Assistant"} side="left">
      <motion.button
        onClick={() => { if (!open) announceOverlay("chat"); setOpen((v) => !v); }}
        whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
        aria-label={open ? "Close JR Assistant" : "Ask JR — chat with the JR Assistant"}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-30 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full bg-accent py-3 pl-3 pr-4 font-display text-sm font-black uppercase italic text-white shadow-lift transition hover:bg-accent-dark sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-5"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="h-8 w-8 object-contain" />
        {open ? "Close" : "Ask JR"}
      </motion.button>
      </IconTip>
    </>
  );
}
