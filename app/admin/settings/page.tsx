"use client";
import type { ReactNode } from "react";
import {
  BadgeCheck, Database, ImageIcon, KeyRound, Mail, MapPin, Phone, ShieldCheck,
  Store, Truck,
} from "lucide-react";
import { ADMIN_EMAIL, useAuth, userAvatarUrl, userDisplayName } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase";
import { site } from "@/lib/site";
import { taka } from "@/lib/types";
import { Card, CardHeader, PageHeader } from "@/components/admin/ui";

function Row({
  icon, label, children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 px-5 py-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
        {icon}
      </span>
      <div className="min-w-0 text-sm leading-relaxed">
        <p className="font-bold">{label}</p>
        <div className="mt-0.5 text-ink/65">{children}</div>
      </div>
    </div>
  );
}

const code = "rounded bg-sand px-1.5 py-0.5 font-mono text-[12px] font-semibold text-ink/80";

export default function AdminSettingsPage() {
  const { user } = useAuth();
  const avatar = userAvatarUrl(user);
  const name = userDisplayName(user);

  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="Store identity, admin access and connection status. Shop details are edited in one file — lib/site.ts."
      />

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        {/* Store */}
        <Card className="overflow-hidden">
          <CardHeader title="Store" subtitle="Shown across the storefront" />
          <div className="divide-y divide-black/[0.05]">
            <Row icon={<Store size={18} aria-hidden />} label={site.name}>
              {site.tagline}. Edit name, phone, email, address and categories in{" "}
              <code className={code}>lib/site.ts</code> — one file updates the whole site.
            </Row>
            <Row icon={<Phone size={18} aria-hidden />} label="Contact">
              <span className="block">{site.phone}</span>
              <span className="flex items-center gap-1.5 break-all">
                <Mail size={13} aria-hidden /> {site.email}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin size={13} aria-hidden /> {site.address}
              </span>
              <span className="mt-1 block text-xs font-semibold text-amber-700">
                Replace the placeholder phone/email with the real shop details in lib/site.ts.
              </span>
            </Row>
            <Row icon={<Truck size={18} aria-hidden />} label="Delivery">
              {taka(site.delivery.insideDhaka)} inside Dhaka · {taka(site.delivery.outsideDhaka)}{" "}
              outside Dhaka · {site.delivery.days}. Edit in <code className={code}>lib/site.ts</code>.
            </Row>
            <Row icon={<ImageIcon size={18} aria-hidden />} label="Logo">
              Temporary JR text logo in <code className={code}>components/Logo.tsx</code> — swap in
              the real logo file there plus <code className={code}>app/icon.svg</code> when ready.
            </Row>
          </div>
        </Card>

        <div className="space-y-6">
          {/* Admin account */}
          <Card className="overflow-hidden">
            <CardHeader title="Admin Account" subtitle="Who can open this panel" />
            <div className="divide-y divide-black/[0.05]">
              <div className="flex items-center gap-3.5 px-5 py-4">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatar} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                ) : (
                  <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent font-display font-extrabold text-white">
                    {(name || "A").charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 text-sm">
                  <p className="flex items-center gap-1.5 truncate font-bold">
                    {name}
                    <BadgeCheck size={15} className="shrink-0 text-brand" aria-hidden />
                  </p>
                  <p className="truncate text-ink/55">{user?.email}</p>
                </div>
                <span className="ml-auto shrink-0 rounded-full bg-brand-light px-2.5 py-1 text-xs font-bold text-brand">
                  Signed in
                </span>
              </div>
              <Row icon={<ShieldCheck size={18} aria-hidden />} label="Access control">
                Only <b>{ADMIN_EMAIL}</b> (Google or email login via Supabase Auth) can open this
                panel and write products/orders — enforced by middleware, this panel&apos;s guard,
                and Supabase RLS policies.
              </Row>
            </div>
          </Card>

          {/* Connection */}
          <Card className="overflow-hidden">
            <CardHeader title="Connection" subtitle="Database, storage and login" />
            <div className="divide-y divide-black/[0.05]">
              <Row icon={<Database size={18} aria-hidden />} label="Supabase">
                {isSupabaseConfigured ? (
                  <span className="font-semibold text-brand">
                    Connected — products, orders and photo uploads use Supabase.
                  </span>
                ) : (
                  <span className="font-semibold text-accent">
                    Not connected yet — set the env vars below in Vercel and redeploy.
                  </span>
                )}
                <ul className="mt-2 list-disc space-y-1.5 pl-5">
                  <li><code className={code}>NEXT_PUBLIC_SUPABASE_URL</code> — Supabase project URL</li>
                  <li><code className={code}>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> — Supabase anon/public key</li>
                  <li>
                    <code className={code}>NEXT_PUBLIC_ADMIN_EMAIL</code> — admin email (keep in
                    sync with <code className={code}>is_admin()</code> in the schema)
                  </li>
                </ul>
              </Row>
              <Row icon={<KeyRound size={18} aria-hidden />} label="Setup checklist">
                <ul className="list-disc space-y-1.5 pl-5">
                  <li>
                    Database + storage + auth policies: run{" "}
                    <code className={code}>supabase/schema.sql</code> in the Supabase SQL editor
                    (see README).
                  </li>
                  <li>
                    Google login: enable the Google provider in Supabase Auth and add the redirect
                    URLs (see README).
                  </li>
                </ul>
              </Row>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
