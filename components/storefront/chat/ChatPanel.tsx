"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useSiteSettings } from "@/lib/settings";
import { Send, X } from "@/components/icons";
import { IconTip } from "@/components/ui/tooltip";

export interface ChatMsg { role: "user" | "assistant"; text: string; }

const CHIPS = [
  "What is the delivery charge?",
  "What sizes do you have?",
  "I want a custom jersey",
  "How can I track my order?",
  "How can I make payment?",
];

function renderText(text: string) {
  return text.split(/(\/(?:product\/[a-z0-9-]+|custom-jersey|track|shop|contact))/g).map((part, i) =>
    part.startsWith("/") ? (
      <Link key={i} href={part} className="font-bold text-cyan-dark underline">{part}</Link>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export function ChatPanel({ onClose }: { onClose: () => void }) {
  const { settings } = useSiteSettings();
  const [msgs, setMsgs] = useState<ChatMsg[]>([
    { role: "assistant", text: "Assalamu alaikum! I'm JR Assistant. Ask me anything about jerseys — prices, sizes, delivery or custom designs." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  async function send(textRaw: string) {
    const text = textRaw.trim().slice(0, 600);
    if (!text || busy) return;
    const next = [...msgs, { role: "user" as const, text }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    setSlow(false);
    const slowTimer = setTimeout(() => setSlow(true), 15_000);
    const controller = new AbortController();
    const abortTimer = setTimeout(() => controller.abort(), 35_000);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: next.slice(-8),
          context: {
            phone: settings.phone, email: settings.email,
            deliveryInside: settings.deliveryInsideDhaka,
            deliveryOutside: settings.deliveryOutsideDhaka,
            deliveryDays: settings.deliveryDays,
            whatsapp: settings.whatsappNumber, bkash: settings.bkashNumber,
            nagad: settings.nagadNumber, openingHours: settings.openingHours,
            address: [settings.shopLocation, settings.address].filter(Boolean).join(", "), city: settings.city,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      setMsgs((m) => [...m, {
        role: "assistant",
        text: data.reply || `Sorry, I can't reply right now. Please contact us: ${settings.phone}`,
      }]);
    } catch {
      setMsgs((m) => [...m, {
        role: "assistant",
        text: `Sorry, there was a connection problem. Please contact us: ${settings.phone}`,
      }]);
    } finally {
      clearTimeout(slowTimer);
      clearTimeout(abortTimer);
      setBusy(false);
      setSlow(false);
    }
  }

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className="fixed bottom-[5.5rem] right-3 sm:bottom-24 sm:right-5 z-[70] flex h-[min(560px,calc(100dvh-120px))] w-[min(380px,calc(100vw-32px))] flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-lift"
      role="dialog" aria-label="JR Assistant — ask me anything about jerseys"
    >
      <div className="speed-lines flex items-center gap-3 bg-brand-dark px-4 py-3 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="" className="h-10 w-10 object-contain" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="font-display text-sm font-black uppercase italic">JR <span className="text-gold">Assistant</span></p>
          <p className="text-[11px] text-white/70">Ask me anything about jerseys · replies instantly</p>
        </div>
        <IconTip label="Close chat" side="left">
          <button onClick={onClose} aria-label="Close chat"
            className="shrink-0 rounded-full bg-white/10 p-2.5 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/40">
            <X size={16} aria-hidden />
          </button>
        </IconTip>
      </div>

      <div className="scrollbar-theme flex-1 space-y-3 overflow-y-auto bg-sand/60 px-4 py-4">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
              m.role === "user" ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-white text-ink"
            }`}>
              {renderText(m.text)}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 text-sm text-ink/60 shadow-sm">
              <span className="motion-safe:animate-pulse">
                {slow ? "Still typing… this is taking a little longer than usual, please wait." : "Typing…"}
              </span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex flex-wrap gap-1.5 border-t bg-white px-3 py-2">
        {CHIPS.map((c) => (
          <button key={c} onClick={() => send(c)} disabled={busy}
            className="rounded-full border border-cyan/50 bg-cyan-light px-3 py-1.5 text-xs font-bold text-cyan-dark transition hover:bg-cyan hover:text-white disabled:opacity-50">
            {c}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="flex gap-2 border-t bg-white p-3"
      >
        <input
          value={input} onChange={(e) => setInput(e.target.value)} maxLength={600}
          placeholder="Type your question…" aria-label="Chat message"
          className="min-w-0 flex-1 rounded-xl border border-black/15 px-3.5 py-2.5 text-sm outline-none focus:border-cyan focus:ring-4 focus:ring-cyan/20"
        />
        <IconTip label="Send message">
          <button type="submit" disabled={busy || !input.trim()} aria-label="Send message"
            className="slash flex shrink-0 items-center justify-center bg-accent px-4 py-2.5 text-white transition hover:bg-accent-dark disabled:opacity-50">
            <Send size={17} aria-hidden />
          </button>
        </IconTip>
      </form>
    </motion.div>
  );
}
