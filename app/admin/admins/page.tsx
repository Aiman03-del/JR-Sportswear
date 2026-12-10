"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Search, ShieldCheck, Trash2, Users } from "../../../components/icons";
import {
  addTeamMember, getTeam, removeTeamMember, setTeamRole, type TeamMember,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { site } from "@/lib/site";
import Pagination from "@/components/admin/Pagination";
import { AppSelect } from "@/components/ui/app-select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { btnPrimary, Card, EmptyState, ErrorBanner, inputCls, PageHeader, SkeletonRows } from "@/components/admin/ui";

const ROLE_OPTIONS = [
  { value: "staff", label: "Staff — products, orders, reviews" },
  { value: "admin", label: "Admin — full access" },
];

export default function AdminTeamPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<TeamMember[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState<TeamMember | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getTeam();
      setRows(r.rows); setAvailable(r.available); setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load team.");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = rows.filter((r) => r.email.includes(query.trim().toLowerCase()));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const adminCount = rows.filter((r) => r.role === "admin").length;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      toast.error("সঠিক email দিন");
      return;
    }
    setBusy(true);
    try {
      await addTeamMember(clean, role, user?.email ?? "");
      toast.success(`${clean} ${role === "admin" ? "Admin" : "Staff"} হিসেবে যোগ হলো`, {
        description: "ওই email দিয়ে login করলেই panel খুলবে।",
      });
      setEmail("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "যোগ করা যায়নি");
    } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Team — Admins & Staff"
        subtitle="Admin = full access। Staff = products, orders, reviews, subscribers — settings/team/users/FAQ নয়। যাকে যোগ করবেন, তাকে ওই email দিয়েই login করতে হবে।" />
      {error && <div className="mt-5"><ErrorBanner message={error} /></div>}
      {!available && !loading && (
        <div className="mt-5"><ErrorBanner message="admins table এখনো তৈরি হয়নি — Supabase-এ schema.sql-এর নতুন অংশ run করুন।" /></div>
      )}

      <Card className="mt-6 p-5">
        <form onSubmit={add} className="flex flex-col gap-3 sm:flex-row">
          <input className={`${inputCls} flex-1`} type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="member@gmail.com"
            aria-label="Team member email" />
          <div className="sm:w-72">
            <AppSelect value={role} options={ROLE_OPTIONS} aria-label="Role"
              onValueChange={(v) => setRole(v as "admin" | "staff")} />
          </div>
          <button type="submit" disabled={busy} className={btnPrimary}>
            <Plus size={16} /> Add Member
          </button>
        </form>
      </Card>

      <label className="relative mt-5 block">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" />
        <input className={`${inputCls} pl-10`} value={query} placeholder="Search email…"
          onChange={(e) => { setQuery(e.target.value); setPage(1); }} aria-label="Search team" />
      </label>

      <Card className="mt-4 overflow-hidden">
        {loading ? <SkeletonRows /> : paged.length === 0 ? (
          <EmptyState icon={<Users size={26} />} title="কেউ নেই"
            text="উপরে email দিয়ে Admin বা Staff যোগ করুন।" />
        ) : (
          <ul className="divide-y divide-black/[0.06]">
            {paged.map((r) => {
              const isOwner = site.adminEmails.includes(r.email);
              const isSelf = user?.email?.toLowerCase() === r.email;
              return (
                <li key={r.email} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${r.role === "admin" ? "bg-pink-light text-accent" : "bg-cyan-light text-cyan-dark"}`}>
                    <ShieldCheck size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {r.email}
                      {isOwner && <span className="ml-2 rounded-full bg-gold-light px-2 py-0.5 text-[11px] font-bold text-gold-dark">Owner</span>}
                      {isSelf && <span className="ml-2 text-xs font-bold text-ink/45">(আপনি)</span>}
                    </p>
                    <p className="text-xs text-ink/50">
                      {r.role === "admin" ? "Admin — full access" : "Staff — limited access"}
                      {r.addedBy && r.addedBy !== "seed" ? ` · added by ${r.addedBy}` : ""}
                    </p>
                  </div>
                  <div className="w-40">
                    <AppSelect value={r.role} aria-label={`Role for ${r.email}`}
                      options={[
                        { value: "admin", label: "Admin" },
                        { value: "staff", label: "Staff" },
                      ]}
                      onValueChange={async (v) => {
                        if (isOwner) { toast.error("Owner-এর role বদলানো যাবে না"); return; }
                        if (v === "staff" && r.role === "admin" && adminCount <= 1) {
                          toast.error("শেষ Admin-কে Staff করা যাবে না");
                          return;
                        }
                        try {
                          await setTeamRole(r.email, v as "admin" | "staff");
                          toast.success("Role বদলে গেছে");
                          load();
                        } catch { toast.error("Role বদলানো যায়নি"); }
                      }} />
                  </div>
                  {!isOwner && (
                    <button onClick={() => setTarget(r)} aria-label={`Remove ${r.email}`}
                      className="rounded-lg p-2 text-ink/40 transition hover:bg-pink-light hover:text-accent">
                      <Trash2 size={17} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <Pagination page={page} pageSize={pageSize} total={filtered.length} label="members"
          onPageChange={setPage}
          onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </Card>

      <AlertDialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Team থেকে বাদ দেবেন?</AlertDialogTitle>
            <AlertDialogDescription>
              {target?.email} আর panel-এ ঢুকতে পারবে না।
              {target && user?.email?.toLowerCase() === target.email
                ? " সাবধান — এটা আপনার নিজের account!"
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!target) return;
                if (target.role === "admin" && adminCount <= 1) {
                  toast.error("শেষ Admin-কে বাদ দেওয়া যাবে না");
                  setTarget(null);
                  return;
                }
                try {
                  await removeTeamMember(target.email);
                  toast.success("Team থেকে বাদ দেওয়া হলো");
                  setTarget(null);
                  load();
                } catch { toast.error("বাদ দেওয়া যায়নি"); }
              }}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
