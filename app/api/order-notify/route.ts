import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

// Order email notification (admin + customer) via SMTP (e.g. Brevo).
// Optional: without SMTP_HOST/USER/PASS env vars this is a graceful no-op.
// The client only sends {code, phone}; the real order is re-read from
// Supabase through the track_order RPC, so nobody can fake an order email
// or spam arbitrary addresses with made-up content. SMS is intentionally
// not included (paid service) — see HANDOVER.md.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
  );
const taka = (n: number) => "Tk " + Number(n || 0).toLocaleString("en-IN");
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// Env values pasted into Vercel sometimes carry surrounding quotes or
// stray whitespace/newlines — that alone makes Brevo reject AUTH (535)
// or the sender (553) before any mail reaches Brevo's logs.
const cleanEnv = (v: string | undefined) =>
  (v ?? "").trim().replace(/^["']|["']$/g, "").trim();

// Parse SMTP_FROM in any of: `Name <a@b.com>`, `a@b.com`, `"Name <a@b.com>"`.
// Returns a nodemailer address object, or null if no valid address inside.
function parseFrom(raw: string): { name: string; address: string } | null {
  const v = cleanEnv(raw);
  const angled = v.match(/^(.*?)<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (angled && isEmail(angled[2]))
    return { name: angled[1].trim().replace(/^["']|["']$/g, "") || "JR Sportswear", address: angled[2].toLowerCase() };
  if (isEmail(v)) return { name: "JR Sportswear", address: v.toLowerCase() };
  const bare = v.match(/[^\s<>"]+@[^\s<>"]+/);
  return bare && isEmail(bare[0]) ? { name: "JR Sportswear", address: bare[0].toLowerCase() } : null;
}

// Safe SMTP error summary for logs/response: codes + server message only,
// never credentials. Brevo: 535 = bad SMTP login/key, 553 = sender not
// verified/authorized, EAUTH/ECONNECTION/ETIMEDOUT = auth/network.
function smtpError(e: unknown) {
  const err = (e ?? {}) as { code?: string; command?: string; responseCode?: number; response?: string; message?: string };
  return {
    code: err.code ?? null,
    command: err.command ?? null,
    responseCode: err.responseCode ?? null,
    message: String(err.response || err.message || e).slice(0, 300),
  };
}

// Small in-memory rate limit (per server instance): 10/min/IP.
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 10;
}

interface OrderRow {
  order_code: string;
  customer_name: string;
  customer_email: string | null;
  phone: string;
  address: string;
  area: string | null;
  items: { name: string; size: string; qty: number; price: number }[];
  subtotal: number;
  discount?: number | null;
  coupon_code?: string | null;
  delivery_charge: number;
  total: number;
  payment_method: string;
  status: string;
}

async function supabaseRpc(fn: string, body: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: anon,
      Authorization: `Bearer ${anon}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("order-notify: supabase rpc failed", fn, res.status,
      (await res.text().catch(() => "")).slice(0, 200));
    return null;
  }
  return res.json().catch(() => null);
}

async function storeEmail(): Promise<string> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return "";
  try {
    const res = await fetch(
      `${url}/rest/v1/site_settings?id=eq.1&select=email,store_name`,
      { headers: { apikey: anon, Authorization: `Bearer ${anon}` }, cache: "no-store" }
    );
    const rows = (await res.json().catch(() => [])) as { email?: string }[];
    return rows?.[0]?.email?.trim().toLowerCase() ?? "";
  } catch {
    return "";
  }
}

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://jr-sportswear.vercel.app").replace(/\/+$/, "");

function orderHtml(o: OrderRow, heading: string, intro: string, cta: { label: string; url: string }): string {
  const rows = (o.items ?? [])
    .map(
      (it) =>
        `<tr><td style="padding:6px 0">${esc(it.name)} <span style="color:#888">(Size ${esc(it.size)} × ${esc(it.qty)})</span></td>` +
        `<td style="padding:6px 0;text-align:right;font-weight:600">${taka(it.price * it.qty)}</td></tr>`
    )
    .join("");
  const discount = Number(o.discount ?? 0);
  return `<!doctype html><html><body style="margin:0;background:#f4f4f6;font-family:Arial,Helvetica,sans-serif;color:#17171f">
  <div style="max-width:560px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden">
    <div style="background:#0b0b10;padding:22px 28px">
      <p style="margin:0;color:#fff;font-size:20px;font-weight:800">JR <span style="color:#dd1c77">SPORTSWEAR</span></p>
    </div>
    <div style="padding:26px 28px">
      <h1 style="margin:0 0 8px;font-size:20px">${esc(heading)}</h1>
      <p style="margin:0 0 18px;color:#555;line-height:1.55">${esc(intro)}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
        <tr><td style="padding:8px 0 2px;color:#666">Subtotal</td><td style="padding:8px 0 2px;text-align:right">${taka(o.subtotal)}</td></tr>
        ${discount > 0 ? `<tr><td style="padding:2px 0;color:#0a7d4f">Coupon ${esc(o.coupon_code ?? "")}</td><td style="padding:2px 0;text-align:right;color:#0a7d4f">-${taka(discount)}</td></tr>` : ""}
        <tr><td style="padding:2px 0;color:#666">Delivery</td><td style="padding:2px 0;text-align:right">${taka(o.delivery_charge)}</td></tr>
        <tr><td style="padding:10px 0 0;border-top:1px solid #eee;font-weight:800">Total (${esc(o.payment_method)})</td>
            <td style="padding:10px 0 0;border-top:1px solid #eee;text-align:right;font-weight:800;color:#dd1c77">${taka(o.total)}</td></tr>
      </table>
      <p style="margin:20px 0 0;font-size:14px;line-height:1.6">
        <b>${esc(o.customer_name)}</b> · ${esc(o.phone)}<br>
        ${esc(o.address)}${o.area ? ` · ${esc(o.area)}` : ""}
      </p>
      <p style="margin:24px 0 0;text-align:center">
        <a href="${esc(cta.url)}" style="display:inline-block;background:#dd1c77;color:#fff;text-decoration:none;font-weight:800;font-size:16px;padding:14px 34px;border-radius:12px">${esc(cta.label)}</a>
      </p>
      <p style="margin:16px 0 0;color:#888;font-size:12px;text-align:center">Order code ${esc(o.order_code)} — keep it for tracking.</p>
    </div>
  </div></body></html>`;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip))
    return NextResponse.json({ ok: false, error: "Too many requests." }, { status: 429 });

  let code = "";
  let phone = "";
  try {
    const body = (await req.json()) as { code?: string; phone?: string };
    code = String(body.code ?? "").trim().slice(0, 32);
    phone = String(body.phone ?? "").trim().slice(0, 32);
  } catch {}
  if (!code || !phone)
    return NextResponse.json({ ok: false, error: "Missing order code or phone." }, { status: 400 });

  const host = cleanEnv(process.env.SMTP_HOST).toLowerCase();
  const user = cleanEnv(process.env.SMTP_USER);
  const pass = cleanEnv(process.env.SMTP_PASS).replace(/\s+/g, "");
  if (!host || !user || !pass)
    return NextResponse.json({ ok: true, configured: false, sent: 0 });

  // Verify the order really exists (code + phone) before sending anything.
  const data = await supabaseRpc("track_order", { p_order_code: code, p_phone: phone });
  const order = (Array.isArray(data) ? data[0] : data) as OrderRow | undefined;
  if (!order)
    return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });

  const adminEmails = (
    process.env.ORDER_NOTIFY_EMAIL ||
    process.env.NEXT_PUBLIC_ADMIN_EMAILS ||
    process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
    ""
  )
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(isEmail);
  const settingsEmail = await storeEmail();
  if (isEmail(settingsEmail) && !adminEmails.includes(settingsEmail))
    adminEmails.push(settingsEmail);

  const customerEmail = (order.customer_email ?? "").trim().toLowerCase();
  // Sender MUST be a Brevo-verified address. Never fall back to the SMTP
  // login (…@smtp-brevo.com is not a sender and Brevo rejects it 553).
  const from =
    parseFrom(process.env.SMTP_FROM ?? "") ??
    (isEmail(settingsEmail) ? { name: "JR Sportswear", address: settingsEmail } : null) ??
    (isEmail(user) && !user.toLowerCase().endsWith("@smtp-brevo.com")
      ? { name: "JR Sportswear", address: user.toLowerCase() }
      : null);
  if (!from) {
    console.error("order-notify: no valid sender (set SMTP_FROM to a verified Brevo sender)");
    return NextResponse.json({
      ok: false, configured: true, sent: 0, failed: 0,
      debug: { reason: "no_valid_sender", hint: "Set SMTP_FROM=JR Sportswear <verified-sender> in Vercel env." },
    });
  }
  const port = Number(cleanEnv(process.env.SMTP_PORT)) || 587;
  const configWarnings: string[] = [];
  if (host.includes("brevo") && !user.toLowerCase().endsWith("@smtp-brevo.com"))
    configWarnings.push("SMTP_USER should be the Brevo SMTP login (…@smtp-brevo.com), not the account email.");
  if (pass.startsWith("xkeysib-"))
    configWarnings.push("SMTP_PASS looks like a Brevo API key (xkeysib-…); SMTP needs an SMTP key instead.");

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // 587 = plain connect + STARTTLS upgrade
    requireTLS: port !== 465, // Brevo refuses AUTH before STARTTLS
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    tls: { servername: host },
  });

  let sent = 0;
  const jobs: { target: string; run: Promise<unknown> }[] = [];
  if (adminEmails.length)
    jobs.push({ target: "admin", run: transporter
        .sendMail({
          from,
          envelope: { from: from.address, to: adminEmails },
          to: adminEmails.join(","),
          subject: `New order ${order.order_code} — ${taka(order.total)} (${order.payment_method})`,
          html: orderHtml(
            order,
            `New order ${order.order_code}`,
            "A customer just placed an order on the website. Call to confirm before dispatch.",
            { label: "View Order", url: `${SITE_URL}/admin/orders?code=${encodeURIComponent(order.order_code)}` }
          ),
        })
        .then(() => sent++) });
  if (isEmail(customerEmail) && !adminEmails.includes(customerEmail))
    jobs.push({ target: "customer", run: transporter
        .sendMail({
          from,
          envelope: { from: from.address, to: customerEmail },
          to: customerEmail,
          subject: `Your JR Sportswear order ${order.order_code} is placed`,
          html: orderHtml(
            order,
            "Thank you for your order!",
            `Your order ${order.order_code} is placed. We will call ${order.phone} to confirm before dispatch.`,
            { label: "Track Your Order", url: `${SITE_URL}/track?code=${encodeURIComponent(order.order_code)}` }
          ),
        })
        .then(() => sent++) });

  const results = await Promise.allSettled(jobs.map((j) => j.run));
  const errors = results.flatMap((r, i) =>
    r.status === "rejected" ? [{ target: jobs[i].target, ...smtpError(r.reason) }] : []
  );
  const failed = errors.length;
  if (failed) console.error("order-notify: emails failed", JSON.stringify(errors));
  return NextResponse.json({
    ok: failed === 0, configured: true, sent, failed,
    ...(failed || configWarnings.length
      ? { debug: { host, port, from: from.address, adminRecipients: adminEmails.length,
                   customerRecipient: isEmail(customerEmail), configWarnings, errors } }
      : {}),
  });
}
