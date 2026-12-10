"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ChevronDown, ChevronUp, MessageSquare, Pencil, Plus, Trash2,
} from "../../../components/icons";
import { deleteFaq, getAllFaqs, saveFaq, type CustomFaq } from "@/lib/api";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { btnGhost, btnPrimary, Card, EmptyState, ErrorBanner, inputCls, PageHeader, SkeletonRows } from "@/components/admin/ui";

export default function AdminFaqsPage() {
  const [rows, setRows] = useState<CustomFaq[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<CustomFaq | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<CustomFaq | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getAllFaqs();
      setRows(r.rows); setAvailable(r.available); setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load FAQs.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  function openForm(faq: CustomFaq | null) {
    setEditing(faq);
    setQuestion(faq?.question ?? "");
    setAnswer(faq?.answer ?? "");
    setIsActive(faq?.isActive ?? true);
    setFormOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) {
      toast.error("প্রশ্ন আর উত্তর দুটোই লিখুন");
      return;
    }
    setBusy(true);
    try {
      await saveFaq({
        id: editing?.id,
        question, answer, isActive,
        sortOrder: editing?.sortOrder ?? rows.length,
      });
      toast.success(editing ? "FAQ update হলো" : "FAQ যোগ হলো");
      setFormOpen(false);
      load();
    } catch { toast.error("Save করা যায়নি"); }
    finally { setBusy(false); }
  }

  async function move(index: number, dir: -1 | 1) {
    const other = rows[index + dir];
    const current = rows[index];
    if (!other || !current) return;
    try {
      await saveFaq({ ...current, sortOrder: other.sortOrder });
      await saveFaq({ ...other, sortOrder: current.sortOrder });
      load();
    } catch { toast.error("Order বদলানো যায়নি"); }
  }

  return (
    <>
      <PageHeader title="FAQs"
        subtitle="নিজের প্রশ্ন-উত্তর যোগ করুন — /faq পেজে auto FAQ-গুলোর নিচে দেখাবে। Delivery/payment/contact FAQ settings থেকে auto তৈরি হয়।"
        action={
          <button onClick={() => openForm(null)} className={btnPrimary}>
            <Plus size={16} /> Add FAQ
          </button>
        } />
      {error && <div className="mt-5"><ErrorBanner message={error} /></div>}
      {!available && !loading && (
        <div className="mt-5"><ErrorBanner message="faqs table এখনো তৈরি হয়নি — Supabase-এ schema.sql-এর নতুন অংশ run করুন।" /></div>
      )}

      <Card className="mt-6 overflow-hidden">
        {loading ? <SkeletonRows /> : rows.length === 0 ? (
          <EmptyState icon={<MessageSquare size={26} />} title="Custom FAQ নেই"
            text="Add FAQ দিয়ে নিজের প্রশ্ন-উত্তর যোগ করুন।" />
        ) : (
          <ul className="divide-y divide-black/[0.06]">
            {rows.map((r, i) => (
              <li key={r.id} className="flex items-start gap-3 px-5 py-4">
                <div className="flex shrink-0 flex-col">
                  <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"
                    className="rounded p-1 text-ink/40 transition hover:text-brand disabled:opacity-30">
                    <ChevronUp size={16} />
                  </button>
                  <button onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Move down"
                    className="rounded p-1 text-ink/40 transition hover:text-brand disabled:opacity-30">
                    <ChevronDown size={16} />
                  </button>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {r.question}
                    {!r.isActive && (
                      <span className="ml-2 rounded-full bg-black/[0.06] px-2 py-0.5 text-[11px] font-bold text-ink/50">Hidden</span>
                    )}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/60">{r.answer}</p>
                </div>
                <button onClick={() => openForm(r)} aria-label="Edit FAQ"
                  className="rounded-lg p-2 text-ink/40 transition hover:bg-brand-light hover:text-brand">
                  <Pencil size={16} />
                </button>
                <button onClick={() => setTarget(r)} aria-label="Delete FAQ"
                  className="rounded-lg p-2 text-ink/40 transition hover:bg-pink-light hover:text-accent">
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit FAQ" : "Add FAQ"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="faq-q">প্রশ্ন</label>
              <input id="faq-q" className={inputCls} value={question}
                onChange={(e) => setQuestion(e.target.value)} placeholder="যেমন: Team order-এ discount আছে?" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="faq-a">উত্তর</label>
              <textarea id="faq-a" className={`${inputCls} min-h-28`} value={answer}
                onChange={(e) => setAnswer(e.target.value)} placeholder="উত্তর লিখুন…" />
            </div>
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input type="checkbox" checked={isActive} className="h-4 w-4 accent-[#dd1c77]"
                onChange={(e) => setIsActive(e.target.checked)} />
              সাইটে দেখান (active)
            </label>
            <DialogFooter>
              <button type="button" className={btnGhost} onClick={() => setFormOpen(false)}>Cancel</button>
              <button type="submit" disabled={busy} className={btnPrimary}>
                {busy ? "Saving…" : "Save FAQ"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>FAQ মুছে ফেলবেন?</AlertDialogTitle>
            <AlertDialogDescription>{target?.question}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!target) return;
                try {
                  await deleteFaq(target.id);
                  toast.success("FAQ মুছে গেছে");
                  setTarget(null);
                  load();
                } catch { toast.error("মুছতে পারিনি"); }
              }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
