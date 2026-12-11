import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import nodemailer from "nodemailer";
import { requireTeam } from "@/lib/admin-server";

// Customer email when admin/staff changes an order status
// (Confirmed / Shipped / Delivered / Cancelled), via the same SMTP
// (Brevo) setup as /api/order-notify. Team session is verified
// server-side and the order is re-read from the database, so the
// recipient/content can never be faked from the client. Without SMTP
// env vars this is a graceful no-op. Automatic WhatsApp would need a
// paid WhatsApp Business API — Admin Orders has a free wa.me button
// instead (admin taps send).

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
  );
const taka = (n: number) => "Tk " + Number(n || 0).toLocaleString("en-IN");
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const cleanEnv = (v: string | undefined) =>
  (v ?? "").trim().replace(/^["']|["']$/g, "").trim();

function parseFrom(raw: string): { name: string; address: string } | null {
  const v = cleanEnv(raw);
  const angled = v.match(/^(.*?)<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (angled && isEmail(angled[2]))
    return { name: angled[1].trim().replace(/^["']|["']$/g, "") || "JR Sportswear", address: angled[2].toLowerCase() };
  if (isEmail(v)) return { name: "JR Sportswear", address: v.toLowerCase() };
  const bare = v.match(/[^\s<>"]+@[^\s<>"]+/);
  return bare && isEmail(bare[0]) ? { name: "JR Sportswear", address: bare[0].toLowerCase() } : null;
}

function smtpError(e: unknown) {
  const err = (e ?? {}) as { code?: string; command?: string; responseCode?: number; response?: string; message?: string };
  return {
    code: err.code ?? null,
    command: err.command ?? null,
    responseCode: err.responseCode ?? null,
    message: String(err.response || err.message || e).slice(0, 300),
  };
}

// Per-instance guard: same order+status emailed at most once per 10 min,
// so double-clicks / retries never spam the customer.
const sentAt = new Map<string, number>();

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://jr-sportswear.vercel.app").replace(/\/+$/, "");

type NotifyStatus = "confirmed" | "shipped" | "delivered" | "cancelled";
const COPY: Record<NotifyStatus, { label: string; heading: string; intro: (code: string) => string; color: string }> = {
  confirmed: {
    label: "Confirmed",
    heading: "Your order is confirmed",
    intro: (c) => `Good news — your order ${c} is confirmed and being prepared. We will email you again when it ships.`,
    color: "#22b8e6",
  },
  shipped: {
    label: "Shipped",
    heading: "Your order is on its way",
    intro: (c) => `Your order ${c} has been shipped. Please keep the payment ready if you chose Cash on Delivery.`,
    color: "#f5b921",
  },
  delivered: {
    label: "Delivered",
    heading: "Your order has been delivered",
    intro: (c) => `Your order ${c} has been delivered. Thank you for shopping with JR Sportswear — we hope you love it!`,
    color: "#0a7d4f",
  },
  cancelled: {
    label: "Cancelled",
    heading: "Your order has been cancelled",
    intro: (c) => `Your order ${c} has been cancelled. If this was a mistake or you need help, please contact us and we will sort it out.`,
    color: "#dd1c77",
  },
};

interface OrderRow {
  id: string;
  order_code: string;
  customer_name: string;
  customer_email: string | null;
  phone: string;
  items: { name: string; size: string; qty: number; price: number }[];
  total: number;
  payment_method: string;
  status: string;
  courier_name?: string | null;
  tracking_id?: string | null;
  tracking_url?: string | null;
}

function statusHtml(o: OrderRow, status: NotifyStatus): string {
  const copy = COPY[status];
  const rows = (o.items ?? [])
    .map(
      (it) =>
        `<tr><td style="padding:6px 0">${esc(it.name)} <span style="color:#888">(Size ${esc(it.size)} × ${esc(it.qty)})</span></td>` +
        `<td style="padding:6px 0;text-align:right;font-weight:600">${taka(it.price * it.qty)}</td></tr>`
    )
    .join("");
  const courier =
    status === "shipped" && (o.courier_name || o.tracking_id || o.tracking_url)
      ? `<p style="margin:16px 0 0;padding:12px 16px;background:#f4f4f6;border-radius:12px;font-size:14px;line-height:1.6">
           <b>Courier:</b> ${esc(o.courier_name || "—")}${o.tracking_id ? `<br><b>Tracking ID:</b> ${esc(o.tracking_id)}` : ""}
           ${o.tracking_url && /^https?:\/\//i.test(o.tracking_url) ? `<br><a href="${esc(o.tracking_url)}" style="color:#dd1c77;font-weight:700">Track with the courier</a>` : ""}
         </p>`
      : "";
  return `<!doctype html><html><body style="margin:0;background:#f4f4f6;font-family:Arial,Helvetica,sans-serif;color:#17171f">
  <div style="max-width:560px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden">
    <div style="background:#0b0b10;padding:22px 28px">
      <p style="margin:0;color:#fff;font-size:20px;font-weight:800">JR <span style="color:#dd1c77">SPORTSWEAR</span></p>
    </div>
    <div style="padding:26px 28px">
      <p style="margin:0 0 10px"><span style="display:inline-block;background:${copy.color};color:#fff;font-weight:800;font-size:12px;letter-spacing:1px;padding:5px 12px;border-radius:999px">${copy.label.toUpperCase()}</span></p>
      <h1 style="margin:0 0 8px;font-size:20px">${esc(copy.heading)}</h1>
      <p style="margin:0 0 18px;color:#555;line-height:1.55">Hi ${esc(o.customer_name)}, ${esc(copy.intro(o.order_code))}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
        <tr><td style="padding:10px 0 0;border-top:1px solid #eee;font-weight:800">Total (${esc(o.payment_method)})</td>
            <td style="padding:10px 0 0;border-top:1px solid #eee;text-align:right;font-weight:800;color:#dd1c77">${taka(o.total)}</td></tr>
      </table>
      ${courier}
      <p style="margin:24px 0 0;text-align:center">
        <a href="${SITE_URL}/track?code=${encodeURIComponent(o.order_code)}" style="display:inline-block;background:#dd1c77;color:#fff;text-decoration:none;font-weight:800;font-size:16px;padding:14px 34px;border-radius:12px">Track Your Order</a>
      </p>
      <p style="margin:16px 0 0;color:#888;font-size:12px;text-align:center">Order code ${esc(o.order_code)} — keep it for tracking.</p>
    </div>
  </div></body></html>`;
}

export async function POST(req: Request) {
  // Admin or staff session required — customers can never trigger this.
  const denied = await requireTeam(true);
  if (denied) return denied;

  let id = "";
  let requested = "";
  try {
    const body = (await req.json()) as { id?: string; code?: string; status?: string };
    id = String(body.id ?? body.code ?? "").trim().slice(0, 64);
    requested = String(body.status ?? "").trim().toLowerCase();
  } catch {}
  if (!id)
    return NextResponse.json({ ok: false, error: "Missing order id." }, { status: 400 });

  const host = cleanEnv(process.env.SMTP_HOST).toLowerCase();
  const user = cleanEnv(process.env.SMTP_USER);
  const pass = cleanEnv(process.env.SMTP_PASS).replace(/\s+/g, "");
  if (!host || !user || !pass)
    return NextResponse.json({ ok: true, configured: false, sent: 0 });

  // Re-read the real order with the team session (RLS applies).
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const cookieStore = cookies();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Middleware refreshes the session.
        }
      },
    },
  });
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq(isUuid ? "id" : "order_code", id)
    .maybeSingle();
  if (error) {
    console.error("order-status-notify: order read failed", error.message);
    return NextResponse.json({ ok: false, error: "Could not read the order." }, { status: 500 });
  }
  const order = data as OrderRow | null;
  if (!order)
    return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });

  // The database status is the truth — never email a status the order
  // is not actually in, and never email for "pending".
  const status = String(order.status ?? "").toLowerCase() as NotifyStatus;
  if (!(status in COPY))
    return NextResponse.json({ ok: true, configured: true, sent: 0, skipped: "status_not_notifiable" });
  if (requested && requested !== status)
    return NextResponse.json({ ok: true, configured: true, sent: 0, skipped: "status_changed" });

  const customerEmail = (order.customer_email ?? "").trim().toLowerCase();
  if (!isEmail(customerEmail))
    return NextResponse.json({ ok: true, configured: true, sent: 0, skipped: "no_customer_email" });

  const dedupeKey = `${order.id}:${status}`;
  const last = sentAt.get(dedupeKey) ?? 0;
  if (Date.now() - last < 10 * 60_000)
    return NextResponse.json({ ok: true, configured: true, sent: 0, skipped: "already_sent" });

  // Sender fallback: store email from settings (never the SMTP login).
  let settingsEmail = "";
  try {
    const { data: rows } = await supabase
      .from("site_settings")
      .select("email")
      .eq("id", 1)
      .maybeSingle();
    settingsEmail = String((rows as { email?: string } | null)?.email ?? "").trim().toLowerCase();
  } catch {}
  const from =
    parseFrom(process.env.SMTP_FROM ?? "") ??
    (isEmail(settingsEmail) ? { name: "JR Sportswear", address: settingsEmail } : null) ??
    (isEmail(user) && !user.toLowerCase().endsWith("@smtp-brevo.com")
      ? { name: "JR Sportswear", address: user.toLowerCase() }
      : null);
  if (!from) {
    console.error("order-status-notify: no valid sender (set SMTP_FROM to a verified Brevo sender)");
    return NextResponse.json({ ok: false, configured: true, sent: 0, failed: 0, debug: { reason: "no_valid_sender" } });
  }

  const port = Number(cleanEnv(process.env.SMTP_PORT)) || 587;
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    tls: { servername: host },
  });

  try {
    await transporter.sendMail({
      from,
      envelope: { from: from.address, to: customerEmail },
      to: customerEmail,
      subject: `Your JR Sportswear order ${order.order_code} is ${COPY[status].label}`,
      html: statusHtml(order, status),
    });
    sentAt.set(dedupeKey, Date.now());
    return NextResponse.json({ ok: true, configured: true, sent: 1, status });
  } catch (e) {
    const err = smtpError(e);
    console.error("order-status-notify: email failed", JSON.stringify(err));
    return NextResponse.json({ ok: false, configured: true, sent: 0, failed: 1, debug: { errors: [err] } });
  }
}
