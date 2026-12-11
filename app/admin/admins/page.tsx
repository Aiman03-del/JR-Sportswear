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
import { IconTip } from "@/components/ui/tooltip";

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
      toast.error("Enter a valid email");
      return;
    }
    setBusy(true);
    try {
      await addTeamMember(clean, role, user?.email ?? "");
      toast.success(`${clean} added as ${role === "admin" ? "Admin" : "Staff"}`, {
        description: "They can open the panel by logging in with that email.",
      });
      setEmail("");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add team member");
    } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Team — Admins & Staff"
        subtitle="Admin = full access. Staff = products, orders, reviews and subscribers — not settings, team, users or FAQs. Anyone you add must log in with that same email." />
      {error && <div className="mt-5"><ErrorBanner message={error} /></div>}
      {!available && !loading && (
        <div className="mt-5"><ErrorBanner message="The admins table has not been created yet — run the new section of schema.sql in Supabase." /></div>
      )}

      <Card className="mt-6 p-5">
        <form onSubmit={add} className="flex flex-col gap-3 sm:flex-row">
          <input className={`${inputCls} min-w-0 flex-1`} type="email" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="member@gmail.com"
            aria-label="Team member email" />
          <div className="min-w-0 sm:w-72">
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
          <EmptyState icon={<Users size={26} />} title="No one yet"
            text="Add an Admin or Staff member using an email above." />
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
                    <p className="truncate font-semibold" title={r.email}>
                      {r.email}
                      {isOwner && <span className="ml-2 rounded-full bg-gold-light px-2 py-0.5 text-[11px] font-bold text-gold-dark">Owner</span>}
                      {isSelf && <span className="ml-2 text-xs font-bold text-ink/45">(You)</span>}
                    </p>
                    <p className="break-words text-xs leading-relaxed text-ink/50 [overflow-wrap:anywhere]">
                      {r.role === "admin" ? "Admin — full access" : "Staff — limited access"}
                      {r.addedBy && r.addedBy !== "seed" ? ` · added by ${r.addedBy}` : ""}
                    </p>
                  </div>
                  <div className="w-40 min-w-0 max-w-full">
                    <AppSelect value={r.role} aria-label={`Role for ${r.email}`}
                      options={[
                        { value: "admin", label: "Admin" },
                        { value: "staff", label: "Staff" },
                      ]}
                      onValueChange={async (v) => {
                        if (isOwner) { toast.error("The Owner's role cannot be changed"); return; }
                        if (v === "staff" && r.role === "admin" && adminCount <= 1) {
                          toast.error("The last Admin cannot be changed to Staff");
                          return;
                        }
                        try {
                          await setTeamRole(r.email, v as "admin" | "staff");
                          toast.success("Role updated");
                          load();
                        } catch { toast.error("Could not change role"); }
                      }} />
                  </div>
                  {!isOwner && (
                    <IconTip label="Remove from team">
                      <button onClick={() => setTarget(r)} aria-label={`Remove ${r.email} from team`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink/40 transition hover:bg-pink-light hover:text-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25">
                        <Trash2 size={17} aria-hidden />
                      </button>
                    </IconTip>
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
            <AlertDialogTitle>Remove from team?</AlertDialogTitle>
            <AlertDialogDescription>
              {target?.email} will no longer be able to access the panel.
              {target && user?.email?.toLowerCase() === target.email
                ? " Warning — this is your own account!"
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!target) return;
                if (target.role === "admin" && adminCount <= 1) {
                  toast.error("The last Admin cannot be removed");
                  setTarget(null);
                  return;
                }
                try {
                  await removeTeamMember(target.email);
                  toast.success("Removed from team");
                  setTarget(null);
                  load();
                } catch { toast.error("Could not remove team member"); }
              }}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
