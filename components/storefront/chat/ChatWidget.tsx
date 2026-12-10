"use client";
import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChatPanel } from "./ChatPanel";

/** Floating customer chat button (hidden in admin). */
export function ChatWidget() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(() => searchParams?.get("chat") === "1");
  if (pathname?.startsWith("/admin")) return null;
  return (
    <>
      <AnimatePresence>{open && <ChatPanel onClose={() => setOpen(false)} />}</AnimatePresence>
      <motion.button
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
        aria-label={open ? "Close chat" : "Chat with JR Sportswear"}
        className="fixed bottom-5 right-4 z-[70] flex items-center gap-2 rounded-full bg-accent py-3 pl-3 pr-4 font-display text-sm font-black uppercase italic text-white shadow-lift transition hover:bg-accent-dark"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.jpg" alt="" className="h-8 w-8 rounded-full bg-white object-cover ring-2 ring-white/70" />
        {open ? "বন্ধ করুন" : "চ্যাট করুন"}
      </motion.button>
    </>
  );
}
