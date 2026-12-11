"use client";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { toast } from "sonner";
import {
  AlertTriangle, Bot, Check, ExternalLink, ImageIcon, Loader2, Send, Sparkles, Upload, X,
} from "../icons";
import { IconTip } from "@/components/ui/tooltip";
import { announceOverlay, useCloseOnOtherOverlay, useEscapeClose } from "@/lib/overlay";
import { optimizeImage } from "@/lib/image";

// Admin AI Assistant: floating chat in the admin panel. Admin/staff type
// in Bangla / Banglish / English ("Real Madrid jersey 850 taka add koro",
// "JR-123456 shipped koro", "sales kemon?") or attach product images /
// a CSV file, and the AI performs the action via /api/admin-ai.
// Destructive actions and image/CSV product drafts need Confirm first.

interface Detail { label: string; value: string }
interface ActionResult {
  tool: string; ok: boolean; title: string;
  details: Detail[]; href?: string; error?: string;
}
interface PendingAction { tool: string; args: Record<string, unknown>; summary: string }
interface PendingProduct {
  name: string; team: string; category: string; description: string;
  tags: string[]; badge: string; price: number; stock: number; imageUrl: string;
}
interface Msg {
  role: "user" | "assistant";
  text: string;
  results?: ActionResult[];
  pending?: PendingAction;
  pendingProducts?: PendingProduct[];
  pendingKind?: "image" | "csv";
  attachments?: string[];
  resolved?: boolean;
}

const SUGGESTIONS = [
  "Sales summary last 7 days",
  "Low stock products",
  "Pending orders",
  "Create coupon EID10, 10% off",
];

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });

export default function AdminAiAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const reduce = useReducedMotion();

  useCloseOnOtherOverlay("admin-ai", () => setOpen(false));
  useEscapeClose(open, () => setOpen(false));
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, open]);

  const push = (m: Msg) => setMessages((prev) => [...prev, m]);

  async function callApi(payload: Record<string, unknown>): Promise<Msg> {
    const res = await fetch("/api/admin-ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `AI request failed (${res.status}).`);
    return {
      role: "assistant",
      text: data.reply || "Done.",
      results: data.results,
      pending: data.pending,
      pendingProducts: data.pendingProducts,
      pendingKind: data.pendingKind,
    };
  }

  async function send(text?: string) {
    const message = (text ?? input).trim();
    if (busy || (!message && !files.length)) return;
    const attached = files;
    setInput("");
    setFiles([]);
    push({
      role: "user",
      text: message || (attached.some((f) => f.name.toLowerCase().endsWith(".csv"))
        ? "Import products from this CSV"
        : "Add product from this image"),
      attachments: attached.map((f) => f.name),
    });
    setBusy(true);
    try {
      const csvFile = attached.find((f) => f.name.toLowerCase().endsWith(".csv"));
      const imageFiles = attached.filter((f) => f.type.startsWith("image/")).slice(0, 10);
      let reply: Msg;
      if (csvFile) {
        reply = await callApi({
          message,
          csv: { text: (await csvFile.text()).slice(0, 200_000), fileName: csvFile.name },
        });
      } else if (imageFiles.length) {
        const images = await Promise.all(
          imageFiles.map(async (f) => {
            // Shrink before sending: faster + stays under body limits.
            const optimized = (await optimizeImage(f, 1000, 0.82).catch(() => null))?.file ?? f;
            return { dataUrl: await fileToDataUrl(optimized), fileName: f.name };
          })
        );
        reply = await callApi({ message, images });
      } else {
        reply = await callApi({
          message,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        });
      }
      push(reply);
      if (reply.results?.some((r) => r.ok)) router.refresh();
    } catch (e) {
      push({
        role: "assistant",
        text: e instanceof Error ? e.message : "Something went wrong. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function confirmPending(index: number) {
    const msg = messages[index];
    if (!msg?.pending || busy) return;
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, resolved: true } : m)));
    setBusy(true);
    try {
      const reply = await callApi({ confirm: msg.pending, message: messages[index - 1]?.text ?? "" });
      push(reply);
      if (reply.results?.some((r) => r.ok)) router.refresh();
    } catch (e) {
      push({ role: "assistant", text: e instanceof Error ? e.message : "Action failed." });
    } finally {
      setBusy(false);
    }
  }

  async function confirmProducts(index: number) {
    const msg = messages[index];
    if (!msg?.pendingProducts?.length || busy) return;
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, resolved: true } : m)));
    setBusy(true);
    try {
      const reply = await callApi({ confirmProducts: msg.pendingProducts });
      push(reply);
      if (reply.results?.some((r) => r.ok)) {
        toast.success("Products added");
        router.refresh();
      }
    } catch (e) {
      push({ role: "assistant", text: e instanceof Error ? e.message : "Import failed." });
    } finally {
      setBusy(false);
    }
  }

  const cancelPending = (index: number) => {
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, resolved: true } : m)));
    push({ role: "assistant", text: "Cancelled. Nothing was changed." });
  };

  const setDraftPrice = (msgIndex: number, productIndex: number, price: number) => {
    setMessages((prev) =>
      prev.map((m, i) =>
        i === msgIndex && m.pendingProducts
          ? {
              ...m,
              pendingProducts: m.pendingProducts.map((p, j) =>
                j === productIndex ? { ...p, price } : p
              ),
            }
          : m
      )
    );
  };

  const onPickFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).filter(
      (f) => f.type.startsWith("image/") || f.name.toLowerCase().endsWith(".csv")
    );
    if (picked.length) setFiles((prev) => [...prev, ...picked].slice(0, 10));
    e.target.value = "";
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Admin AI Assistant"
            className="fixed bottom-[max(5.5rem,env(safe-area-inset-bottom))] right-3 z-[60] flex h-[min(620px,calc(100dvh-8rem))] w-[min(400px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xl sm:right-5"
          >
            {/* Header */}
            <header className="flex shrink-0 items-center gap-3 bg-brand-dark px-4 py-3.5 text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent">
                <Bot size={20} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-sm font-extrabold uppercase italic tracking-wide">
                  Admin AI Assistant
                </span>
                <span className="block truncate text-xs text-white/60">
                  Tell me in Bangla or English — I will do it
                </span>
              </span>
              <IconTip label="Close AI Assistant" side="left">
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Assistant"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white/75 transition hover:bg-white/10 hover:text-white"
                >
                  <X size={18} aria-hidden />
                </button>
              </IconTip>
            </header>

            {/* Messages */}
            <div ref={scrollRef} className="scrollbar-theme min-h-0 flex-1 space-y-3 overflow-y-auto bg-sand/50 px-3.5 py-4">
              {!messages.length && (
                <div className="space-y-3">
                  <p className="rounded-2xl bg-white px-4 py-3 text-sm leading-relaxed text-ink/75 shadow-sm">
                    I can add products, change price/stock, create coupons, update
                    order status, hide/show products, add categories and show sales.
                    Attach product <b>images</b> or a <b>CSV</b> and I will create
                    the products for you.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => send(s)}
                        className="rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-semibold text-ink/70 shadow-sm transition hover:border-accent/50 hover:text-accent"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div className={`max-w-[92%] space-y-2 ${m.role === "user" ? "text-right" : ""}`}>
                    <div
                      className={`inline-block whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-left text-sm leading-relaxed shadow-sm ${
                        m.role === "user"
                          ? "rounded-br-md bg-brand text-white"
                          : "rounded-bl-md bg-white text-ink/85"
                      }`}
                    >
                      {m.text}
                      {m.attachments?.length ? (
                        <span className="mt-1.5 flex flex-wrap gap-1.5">
                          {m.attachments.map((name) => (
                            <span key={name} className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">
                              <ImageIcon size={11} aria-hidden /> {name}
                            </span>
                          ))}
                        </span>
                      ) : null}
                    </div>

                    {/* Result cards */}
                    {m.results?.map((r, j) => (
                      <div
                        key={j}
                        className={`rounded-2xl border bg-white px-3.5 py-3 text-left shadow-sm ${
                          r.ok ? "border-emerald-200" : "border-red-200"
                        }`}
                      >
                        <p className={`flex items-center gap-1.5 text-sm font-bold ${r.ok ? "text-emerald-700" : "text-accent"}`}>
                          {r.ok ? <Check size={15} aria-hidden /> : <AlertTriangle size={15} aria-hidden />}
                          {r.title}
                        </p>
                        {r.error && <p className="mt-1 text-sm text-ink/70">{r.error}</p>}
                        {r.details.length > 0 && (
                          <dl className="mt-2 space-y-1">
                            {r.details.map((d, k) => (
                              <div key={k} className="flex items-baseline justify-between gap-3 text-sm">
                                <dt className="shrink-0 text-ink/50">{d.label}</dt>
                                <dd className="break-words text-right font-semibold text-ink/85">{d.value}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        {r.ok && r.href && (
                          <Link
                            href={r.href}
                            className="mt-2.5 inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline"
                          >
                            Open <ExternalLink size={13} aria-hidden />
                          </Link>
                        )}
                      </div>
                    ))}

                    {/* Destructive action confirmation */}
                    {m.pending && !m.resolved && (
                      <div className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-left shadow-sm">
                        <p className="flex items-start gap-2 text-sm font-semibold text-amber-900">
                          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden />
                          {m.pending.summary}
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            onClick={() => confirmPending(i)}
                            disabled={busy}
                            className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-white transition hover:bg-accent-dark disabled:opacity-60"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => cancelPending(i)}
                            disabled={busy}
                            className="rounded-xl border border-black/15 bg-white px-4 py-2 text-sm font-bold text-ink/70 transition hover:border-black/30 disabled:opacity-60"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Image / CSV product drafts */}
                    {m.pendingProducts?.length ? (
                      <div className="space-y-2 text-left">
                        {m.pendingProducts.slice(0, 10).map((p, j) => (
                          <div key={j} className="flex gap-3 rounded-2xl border border-black/[0.08] bg-white px-3 py-3 shadow-sm">
                            {p.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-xl border border-black/[0.06] object-cover" />
                            ) : (
                              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-sand text-ink/35">
                                <ImageIcon size={20} aria-hidden />
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-2 text-sm font-bold leading-snug">{p.name}</p>
                              <p className="mt-0.5 truncate text-xs text-ink/50">
                                {p.category}{p.team ? ` · ${p.team}` : ""} · stock {p.stock}
                              </p>
                              <label className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink/55">
                                Price Tk
                                <input
                                  type="number"
                                  min={1}
                                  value={p.price || ""}
                                  disabled={m.resolved}
                                  onChange={(e) => setDraftPrice(i, j, Number(e.target.value))}
                                  aria-label={`Price for ${p.name}`}
                                  className="w-24 rounded-lg border border-black/15 px-2 py-1 text-sm font-bold text-ink outline-none focus:border-brand"
                                />
                              </label>
                            </div>
                          </div>
                        ))}
                        {m.pendingProducts.length > 10 && (
                          <p className="px-1 text-xs font-semibold text-ink/50">
                            +{m.pendingProducts.length - 10} more products
                          </p>
                        )}
                        {!m.resolved && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => confirmProducts(i)}
                              disabled={busy}
                              className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-white transition hover:bg-accent-dark disabled:opacity-60"
                            >
                              Confirm — add {m.pendingProducts.length} product{m.pendingProducts.length === 1 ? "" : "s"}
                            </button>
                            <button
                              onClick={() => cancelPending(i)}
                              disabled={busy}
                              className="rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm font-bold text-ink/70 transition hover:border-black/30 disabled:opacity-60"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}

              {busy && (
                <p className="flex items-center gap-2 px-1 text-sm font-semibold text-ink/55">
                  <Loader2 size={15} className="animate-spin" aria-hidden /> Working…
                </p>
              )}
            </div>

            {/* Composer */}
            <div className="shrink-0 border-t border-black/[0.07] bg-white px-3 py-3">
              {files.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {files.map((f, i) => (
                    <span key={`${f.name}-${i}`} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-sand px-2.5 py-1 text-xs font-semibold text-ink/70">
                      <span className="max-w-[160px] truncate">{f.name}</span>
                      <button
                        onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                        aria-label={`Remove ${f.name}`}
                        className="text-ink/45 hover:text-accent"
                      >
                        <X size={12} aria-hidden />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-end gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,.csv"
                  multiple
                  hidden
                  onChange={onPickFiles}
                  aria-label="Attach product images or CSV"
                />
                <IconTip label="Attach image / CSV" side="top">
                  <button
                    onClick={() => fileRef.current?.click()}
                    aria-label="Attach product images or CSV file"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-white text-ink/65 shadow-sm transition hover:border-accent/50 hover:text-accent"
                  >
                    <Upload size={18} aria-hidden />
                  </button>
                </IconTip>
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  rows={1}
                  placeholder="Tell me what to do… (Bangla / English)"
                  aria-label="Message the Admin AI Assistant"
                  className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-black/10 bg-sand/60 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-ink/40 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
                />
                <IconTip label="Send" side="top">
                  <button
                    onClick={() => send()}
                    disabled={busy || (!input.trim() && !files.length)}
                    aria-label="Send message"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-white shadow-sm transition hover:bg-accent-dark disabled:opacity-50"
                  >
                    {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Send size={18} aria-hidden />}
                  </button>
                </IconTip>
              </div>
              <p className="mt-2 px-1 text-[11px] leading-relaxed text-ink/40">
                Example: “Argentina jersey 950 taka, stock 20 add koro” — or attach a
                photo and write the price.
              </p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <IconTip label={open ? "Close AI Assistant" : "Admin AI Assistant"} side="left">
        <motion.button
          onClick={() => {
            if (!open) announceOverlay("admin-ai");
            setOpen((v) => !v);
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          aria-label={open ? "Close Admin AI Assistant" : "Open Admin AI Assistant"}
          aria-expanded={open}
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-[60] flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full bg-brand-dark py-3 pl-3.5 pr-4 font-display text-sm font-black uppercase italic text-white shadow-lift ring-1 ring-white/20 transition hover:bg-black sm:right-5"
        >
          <Sparkles size={18} className="text-accent" aria-hidden />
          {open ? "Close" : "AI Assistant"}
        </motion.button>
      </IconTip>
    </>
  );
}
