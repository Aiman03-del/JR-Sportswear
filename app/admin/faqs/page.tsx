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
      toast.error("Enter both a question and an answer");
      return;
    }
    setBusy(true);
    try {
      await saveFaq({
        id: editing?.id,
        question, answer, isActive,
        sortOrder: editing?.sortOrder ?? rows.length,
      });
      toast.success(editing ? "FAQ updated" : "FAQ added");
      setFormOpen(false);
      load();
    } catch { toast.error("Could not save FAQ"); }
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
    } catch { toast.error("Could not change the order"); }
  }

  return (
    <>
      <PageHeader title="FAQs"
        subtitle="Add your own questions and answers — they will appear below the automatic FAQs on the /faq page. Delivery, payment and contact FAQs are generated automatically from settings."
        action={
          <button onClick={() => openForm(null)} className={btnPrimary}>
            <Plus size={16} /> Add FAQ
          </button>
        } />
      {error && <div className="mt-5"><ErrorBanner message={error} /></div>}
      {!available && !loading && (
        <div className="mt-5"><ErrorBanner message="The faqs table has not been created yet — run the new section of schema.sql in Supabase." /></div>
      )}

      <Card className="mt-6 overflow-hidden">
        {loading ? <SkeletonRows /> : rows.length === 0 ? (
          <EmptyState icon={<MessageSquare size={26} />} title="No custom FAQs yet"
            text="Use Add FAQ to add your own questions and answers." />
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
              <label className="mb-1.5 block text-sm font-bold" htmlFor="faq-q">Question</label>
              <input id="faq-q" className={inputCls} value={question}
                onChange={(e) => setQuestion(e.target.value)} placeholder="For example: Is there a discount on team orders?" />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-bold" htmlFor="faq-a">Answer</label>
              <textarea id="faq-a" className={`${inputCls} min-h-28`} value={answer}
                onChange={(e) => setAnswer(e.target.value)} placeholder="Write your answer…" />
            </div>
            <label className="flex items-center gap-2.5 text-sm font-semibold">
              <input type="checkbox" checked={isActive} className="h-4 w-4 accent-[#dd1c77]"
                onChange={(e) => setIsActive(e.target.checked)} />
              Show on site (active)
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
            <AlertDialogTitle>Delete this FAQ?</AlertDialogTitle>
            <AlertDialogDescription>{target?.question}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!target) return;
                try {
                  await deleteFaq(target.id);
                  toast.success("FAQ deleted");
                  setTarget(null);
                  load();
                } catch { toast.error("Could not delete FAQ"); }
              }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
