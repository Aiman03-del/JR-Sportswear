import { NextResponse, type NextRequest } from "next/server";
import { currentTeamRole, serverSupabase, type TeamRole } from "@/lib/admin-server";
import { slugify } from "@/lib/types";
import { AI_GENERIC_MESSAGE, AI_QUOTA_MESSAGE, isAiQuotaError } from "@/lib/ai-errors";

// Admin AI Assistant — admin/staff tell the AI (Bangla / Banglish /
// English) what to do and it performs store actions server-side with the
// signed-in team session, so Supabase RLS still decides what is allowed.
// Gemini structured intent: model returns {reply, actions[]}; every
// action is validated here before execution. Destructive actions
// (cancel order, hide product, very large discount/price change) are
// returned as `pending` for the UI to confirm first.
// Also accepts product image uploads (Gemini vision -> product draft,
// image stored on ImageKit) and CSV files (bulk product import).

const MODELS = [
  process.env.GEMINI_MODEL || "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
].filter((m, i, a) => a.indexOf(m) === i);

type SB = NonNullable<ReturnType<typeof serverSupabase>>;
type Args = Record<string, unknown>;

interface Detail { label: string; value: string }
interface ActionResult {
  tool: string;
  ok: boolean;
  title: string;
  details: Detail[];
  href?: string;
  error?: string;
}
interface PendingAction {
  tool: string;
  args: Args;
  summary: string;
}
interface PendingProduct {
  name: string;
  team: string;
  category: string;
  description: string;
  tags: string[];
  badge: string;
  price: number; // suggested; admin can edit in UI before confirming
  stock: number;
  imageUrl: string;
}

const taka = (n: number) => "Tk " + Math.round(n).toLocaleString("en-IN");
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(n) ? n : null;
};
const isBangla = (s: string) => /[\u0980-\u09FF]/.test(s);

// Simple per-user rate limit so the free Gemini quota can't be burned.
const hits = new Map<string, number[]>();
function rateLimited(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(key, list);
  return list.length > 30;
}

// ---------------------------------------------------------------- Gemini
async function geminiJson(
  apiKey: string,
  parts: Array<Record<string, unknown>>,
  state?: { quota: boolean }
): Promise<Record<string, unknown> | null> {
  for (const model of MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 40_000);
      let res: Response;
      try {
        res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            signal: controller.signal,
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            body: JSON.stringify({
              contents: [{ role: "user", parts }],
              generationConfig: {
                temperature: 0.3,
                responseMimeType: "application/json",
                maxOutputTokens: 2048,
                ...(model.includes("2.5") || model.includes("flash-latest")
                  ? { thinkingConfig: { thinkingBudget: 0 } }
                  : {}),
              },
            }),
          }
        );
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        if (state && isAiQuotaError(res.status, detail)) state.quota = true;
        // Quota (429), unknown model (404) and transient 5xx: try next model.
        if ([404, 429, 500, 502, 503].includes(res.status)) continue;
        if (isAiQuotaError(res.status, detail)) continue;
        return null;
      }
      const data = await res.json();
      const text = (data?.candidates?.[0]?.content?.parts ?? [])
        .filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text?: string }) => p.text ?? "")
        .join("");
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) continue;
      return JSON.parse(match[0]) as Record<string, unknown>;
    } catch {
      // try next model
    }
  }
  return null;
}

// ------------------------------------------------------------ data helpers
async function categoryNames(sb: SB): Promise<string[]> {
  const { data } = await sb.from("categories").select("name").order("sort_order");
  const names = (data ?? []).map((r: { name: string }) => r.name).filter(Boolean);
  return names.length ? names : ["Club Jerseys", "National Team", "Retro", "Shorts"];
}

interface ProductRow {
  id: string; slug: string; name: string; team: string | null;
  category: string; price: number; stock: number; is_active?: boolean | null;
}

async function findProduct(
  sb: SB, query: string
): Promise<{ product?: ProductRow; error?: string }> {
  const q = query.trim();
  if (!q) return { error: "Which product? Please give the product name." };
  const { data, error } = await sb
    .from("products")
    .select("id, slug, name, team, category, price, stock, is_active")
    .ilike("name", `%${q.replace(/[%_]/g, " ")}%`)
    .limit(10);
  if (error) return { error: error.message };
  const rows = (data ?? []) as ProductRow[];
  if (!rows.length) return { error: `No product found matching "${q}".` };
  const exact = rows.find((r) => r.name.toLowerCase() === q.toLowerCase());
  if (exact) return { product: exact };
  if (rows.length > 1)
    return {
      error: `More than one product matches "${q}": ${rows.map((r) => r.name).join("; ")}. Which one?`,
    };
  return { product: rows[0] };
}

async function uniqueSlug(sb: SB, name: string): Promise<string> {
  const base = slugify(name) || "product";
  for (let i = 0; i < 20; i++) {
    const slug = i === 0 ? base : `${base}-${i + 1}`;
    const { data } = await sb.from("products").select("id").eq("slug", slug).maybeSingle();
    if (!data) return slug;
  }
  return `${base}-${Date.now()}`;
}

const missingColumn = (e: { code?: string; message?: string } | null, col: string) =>
  Boolean(e && (e.code === "PGRST204" || e.code === "42703" ||
    (new RegExp(col).test(e.message ?? "") && /column|schema cache/i.test(e.message ?? ""))));

async function insertProduct(sb: SB, p: PendingProduct & { featured?: boolean }) {
  const slug = await uniqueSlug(sb, p.name);
  const row: Record<string, unknown> = {
    name: p.name, slug, team: p.team || null, category: p.category,
    price: Math.round(p.price), badge: p.badge || null,
    description: p.description || null, tags: p.tags.slice(0, 10),
    image_url: p.imageUrl || null, sizes: ["M", "L", "XL", "XXL"],
    stock: Math.max(0, Math.round(p.stock)), featured: Boolean(p.featured),
    is_active: true,
  };
  let { data, error } = await sb.from("products").insert(row).select("id, slug, name").single();
  if (missingColumn(error, "is_active|tags")) {
    const { is_active: _a, tags: _t, ...rest } = row;
    ({ data, error } = await sb.from("products").insert(rest).select("id, slug, name").single());
  }
  if (error) throw new Error(error.message);
  return data as { id: string; slug: string; name: string };
}

// ------------------------------------------------------------- image store
async function storeImage(
  sb: SB, dataUrl: string, fileName: string
): Promise<string> {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!match) throw new Error("Unsupported image. Use JPG, PNG or WebP.");
  const [, mime, b64] = match;
  if (b64.length > 6_000_000) throw new Error("Image is too large (max about 4 MB).");
  const safeName = (fileName || "product.jpg").replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80);

  // Preferred: ImageKit (private key server-side, basic auth).
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  const publicKey = process.env.NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY;
  if (privateKey && publicKey) {
    try {
      const form = new FormData();
      form.append("file", dataUrl);
      form.append("fileName", safeName);
      form.append("folder", "/jr-sportswear/products");
      form.append("useUniqueFileName", "true");
      const res = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
        method: "POST",
        headers: {
          Authorization: "Basic " + Buffer.from(privateKey + ":").toString("base64"),
        },
        body: form,
      });
      const data = (await res.json().catch(() => null)) as { url?: string } | null;
      if (res.ok && data?.url)
        return `${data.url}${data.url.includes("?") ? "&" : "?"}tr=w-1200,q-82,f-auto`;
    } catch {
      // fall through to Supabase Storage
    }
  }
  // Fallback: Supabase Storage bucket (team session, RLS applies).
  const ext = mime.split("/")[1].replace("jpeg", "jpg");
  const path = `ai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage
    .from("product-images")
    .upload(path, Buffer.from(b64, "base64"), { contentType: mime, cacheControl: "31536000" });
  if (error) throw new Error(`Image upload failed: ${error.message}`);
  return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

// ------------------------------------------------------------------ actions
const ADMIN_ONLY = new Set(["create_coupon", "add_category"]);

function needsConfirm(tool: string, args: Args): string | null {
  if (tool === "set_product_visibility" && args.visible === false)
    return `Hide "${str(args.product)}" from the shop? Customers will not see it.`;
  if (tool === "change_order_status" && str(args.status).toLowerCase() === "cancelled")
    return `Cancel order ${str(args.order_code).toUpperCase()}?`;
  if (tool === "create_coupon") {
    const v = num(args.value) ?? 0;
    if ((str(args.type) !== "fixed" && v > 50) || (str(args.type) === "fixed" && v > 1000))
      return `Create a large coupon ${str(args.code).toUpperCase()} (${str(args.type) === "fixed" ? taka(v) : v + "%"} off)?`;
  }
  return null;
}

async function execute(
  sb: SB, role: TeamRole, tool: string, args: Args, confirmed: boolean
): Promise<{ result?: ActionResult; pending?: PendingAction }> {
  const fail = (title: string, error: string): { result: ActionResult } => ({
    result: { tool, ok: false, title, details: [], error },
  });
  if (ADMIN_ONLY.has(tool) && role !== "admin")
    return fail("Admin only", "Only an admin can do this. Staff cannot create coupons or categories.");
  const confirmText = needsConfirm(tool, args);
  if (confirmText && !confirmed)
    return { pending: { tool, args, summary: confirmText } };

  try {
    switch (tool) {
      case "add_product": {
        const name = str(args.name, 160);
        const price = num(args.price);
        if (!name) return fail("Add product", "Product name is missing.");
        if (!price || price <= 0) return fail("Add product", "Please give a price in Tk.");
        const cats = await categoryNames(sb);
        const wanted = str(args.category, 60);
        const category =
          cats.find((c) => c.toLowerCase() === wanted.toLowerCase()) ??
          (wanted ? null : "Club Jerseys");
        if (!category)
          return fail("Add product", `Category "${wanted}" does not exist. Existing: ${cats.join(", ")}.`);
        const created = await insertProduct(sb, {
          name, team: str(args.team, 80), category,
          description: str(args.description, 600),
          tags: Array.isArray(args.tags) ? args.tags.map((t) => str(t, 40)).filter(Boolean) : [],
          badge: str(args.badge, 30), price,
          stock: num(args.stock) ?? 0, imageUrl: str(args.image_url, 500),
          featured: args.featured === true,
        });
        return { result: {
          tool, ok: true, title: "Product added", href: `/product/${created.slug}`,
          details: [
            { label: "Name", value: created.name },
            { label: "Price", value: taka(price) },
            { label: "Category", value: category },
            { label: "Stock", value: String(Math.max(0, Math.round(num(args.stock) ?? 0))) },
          ],
        } };
      }
      case "update_product": {
        const found = await findProduct(sb, str(args.product, 160));
        if (!found.product) return fail("Update product", found.error ?? "Product not found.");
        const p = found.product;
        const patch: Record<string, unknown> = {};
        const details: Detail[] = [{ label: "Product", value: p.name }];
        const price = num(args.price);
        if (price !== null) {
          if (price <= 0) return fail("Update product", "Price must be more than 0.");
          if (!confirmed && p.price > 0 && Math.abs(price - p.price) / p.price > 0.5)
            return { pending: { tool, args, summary: `Change price of "${p.name}" from ${taka(p.price)} to ${taka(price)}? That is a big change.` } };
          patch.price = Math.round(price);
          details.push({ label: "Price", value: `${taka(p.price)} → ${taka(price)}` });
        }
        const stock = num(args.stock);
        const delta = num(args.stock_delta);
        if (stock !== null || delta !== null) {
          const next = Math.max(0, Math.round(stock !== null ? stock : p.stock + (delta ?? 0)));
          patch.stock = next;
          details.push({ label: "Stock", value: `${p.stock} → ${next}` });
        }
        if (!Object.keys(patch).length)
          return fail("Update product", "Tell me the new price or stock.");
        const { data, error } = await sb.from("products").update(patch).eq("id", p.id).select("id");
        if (error) return fail("Update product", error.message);
        if (!data?.length) return fail("Update product", "Update was blocked by permissions.");
        return { result: { tool, ok: true, title: "Product updated", details, href: `/product/${p.slug}` } };
      }
      case "set_product_visibility": {
        const found = await findProduct(sb, str(args.product, 160));
        if (!found.product) return fail("Product visibility", found.error ?? "Product not found.");
        const visible = args.visible !== false;
        const { data, error } = await sb.from("products")
          .update({ is_active: visible }).eq("id", found.product.id).select("id");
        if (error) {
          if (missingColumn(error, "is_active"))
            return fail("Product visibility", "Run supabase/delta-admin-ai.sql in Supabase first, then hide/show will work.");
          return fail("Product visibility", error.message);
        }
        if (!data?.length) return fail("Product visibility", "Update was blocked by permissions.");
        return { result: {
          tool, ok: true,
          title: visible ? "Product shown" : "Product hidden",
          details: [{ label: "Product", value: found.product.name }],
          href: "/admin/products",
        } };
      }
      case "create_coupon": {
        const code = str(args.code, 40).toUpperCase().replace(/[^A-Z0-9_-]/g, "");
        const type = str(args.type) === "fixed" ? "fixed" : "percent";
        const value = num(args.value);
        if (!code) return fail("Create coupon", "Coupon code is missing.");
        if (!value || value <= 0 || (type === "percent" && value > 100))
          return fail("Create coupon", type === "percent" ? "Percent must be 1–100." : "Amount must be more than 0.");
        const days = num(args.expires_days);
        const { error } = await sb.from("coupons").insert({
          code, type, value: Math.round(value),
          min_order: Math.max(0, Math.round(num(args.min_order) ?? 0)),
          max_uses: num(args.max_uses) ? Math.max(1, Math.round(num(args.max_uses)!)) : null,
          expires_at: days ? new Date(Date.now() + days * 86400_000).toISOString() : null,
          is_active: true,
        });
        if (error)
          return fail("Create coupon", error.code === "23505" ? `Coupon ${code} already exists.` : error.message);
        return { result: {
          tool, ok: true, title: "Coupon created", href: "/admin/coupons",
          details: [
            { label: "Code", value: code },
            { label: "Discount", value: type === "percent" ? `${Math.round(value)}%` : taka(value) },
            { label: "Min order", value: taka(num(args.min_order) ?? 0) },
            ...(days ? [{ label: "Valid", value: `${Math.round(days)} days` }] : []),
          ],
        } };
      }
      case "change_order_status": {
        const raw = str(args.order_code, 40).toUpperCase();
        const code = raw.startsWith("JR-") ? raw : `JR-${raw.replace(/^JR/, "")}`;
        const status = str(args.status).toLowerCase();
        if (!["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(status))
          return fail("Order status", "Status must be pending, confirmed, shipped, delivered or cancelled.");
        const { data: order, error: findErr } = await sb.from("orders")
          .select("id, order_code, status, total, customer_name")
          .ilike("order_code", code).maybeSingle();
        if (findErr) return fail("Order status", findErr.message);
        if (!order) return fail("Order status", `Order ${code} not found.`);
        const { data, error } = await sb.from("orders")
          .update({ status }).eq("id", order.id).select("id");
        if (error) return fail("Order status", error.message);
        if (!data?.length) return fail("Order status", "Update was blocked by permissions.");
        return { result: {
          tool, ok: true, title: "Order status changed",
          href: `/admin/orders?code=${order.order_code}`,
          details: [
            { label: "Order", value: order.order_code },
            { label: "Customer", value: order.customer_name },
            { label: "Status", value: `${order.status} → ${status}` },
            { label: "Total", value: taka(order.total) },
          ],
        } };
      }
      case "add_category": {
        const name = str(args.name, 80);
        if (!name) return fail("Add category", "Category name is missing.");
        const { data: existing } = await sb.from("categories").select("sort_order")
          .order("sort_order", { ascending: false }).limit(1);
        const sort = ((existing?.[0]?.sort_order as number) ?? -1) + 1;
        const { error } = await sb.from("categories").insert({
          name, slug: slugify(name) || "category",
          note: str(args.note, 160), image_url: null, sort_order: sort, is_active: true,
        });
        if (error)
          return fail("Add category", error.code === "23505" ? `Category "${name}" already exists.` : error.message);
        return { result: {
          tool, ok: true, title: "Category added", href: "/admin/categories",
          details: [{ label: "Category", value: name }],
        } };
      }
      case "sales_summary": {
        const days = Math.min(90, Math.max(1, Math.round(num(args.days) ?? 7)));
        const since = new Date(Date.now() - days * 86400_000).toISOString();
        const { data: orders, error } = await sb.from("orders")
          .select("order_code, status, total, items, created_at")
          .gte("created_at", since).order("created_at", { ascending: false }).limit(500);
        if (error) return fail("Sales summary", error.message);
        const rows = orders ?? [];
        const live = rows.filter((o) => o.status !== "cancelled");
        const revenue = live.reduce((s, o) => s + (o.total ?? 0), 0);
        const byStatus = new Map<string, number>();
        rows.forEach((o) => byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1));
        const sold = new Map<string, number>();
        live.forEach((o) => (Array.isArray(o.items) ? o.items : []).forEach(
          (i: { name?: string; qty?: number }) =>
            sold.set(i.name ?? "Item", (sold.get(i.name ?? "Item") ?? 0) + (i.qty ?? 1))
        ));
        const top = Array.from(sold.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);
        const { data: low } = await sb.from("products")
          .select("name, stock").lte("stock", 5).order("stock").limit(5);
        return { result: {
          tool, ok: true, title: `Sales — last ${days} days`, href: "/admin",
          details: [
            { label: "Orders", value: String(rows.length) },
            { label: "Revenue", value: taka(revenue) },
            { label: "Pending", value: String(byStatus.get("pending") ?? 0) },
            { label: "Delivered", value: String(byStatus.get("delivered") ?? 0) },
            ...(top.length ? [{ label: "Top selling", value: top.map(([n, q]) => `${n} ×${q}`).join(", ") }] : []),
            ...(low?.length ? [{ label: "Low stock", value: low.map((p) => `${p.name} (${p.stock})`).join(", ") }] : []),
          ],
        } };
      }
      case "search_products": {
        const q = str(args.query, 120);
        let query = sb.from("products")
          .select("name, slug, category, price, stock, is_active")
          .order("created_at", { ascending: false }).limit(10);
        if (q) query = query.ilike("name", `%${q.replace(/[%_]/g, " ")}%`);
        const { data, error } = await query;
        if (error) return fail("Products", error.message);
        const rows = data ?? [];
        return { result: {
          tool, ok: true, title: q ? `Products matching "${q}"` : "Latest products",
          href: "/admin/products",
          details: rows.length
            ? rows.map((p) => ({
                label: p.name,
                value: `${taka(p.price)} · stock ${p.stock}${p.is_active === false ? " · hidden" : ""}`,
              }))
            : [{ label: "Result", value: "No products found." }],
        } };
      }
      case "list_orders": {
        const status = str(args.status).toLowerCase();
        let query = sb.from("orders")
          .select("order_code, customer_name, status, total, created_at")
          .order("created_at", { ascending: false }).limit(10);
        if (["pending", "confirmed", "shipped", "delivered", "cancelled"].includes(status))
          query = query.eq("status", status);
        const { data, error } = await query;
        if (error) return fail("Orders", error.message);
        const rows = data ?? [];
        return { result: {
          tool, ok: true, title: status ? `${status} orders` : "Latest orders",
          href: "/admin/orders",
          details: rows.length
            ? rows.map((o) => ({
                label: o.order_code,
                value: `${o.customer_name} · ${o.status} · ${taka(o.total)}`,
              }))
            : [{ label: "Result", value: "No orders found." }],
        } };
      }
      default:
        return fail("Unknown action", `I cannot do "${tool}" yet.`);
    }
  } catch (e) {
    return fail("Action failed", e instanceof Error ? e.message : "Something went wrong.");
  }
}

// --------------------------------------------------------------------- CSV
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell.trim()); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell.trim()); cell = "";
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

const HEADER_MAP: Record<string, string> = {
  name: "name", title: "name", product: "name", product_name: "name", "product name": "name",
  price: "price", selling_price: "price", amount: "price", tk: "price",
  old_price: "oldPrice", regular_price: "oldPrice", compare_price: "oldPrice",
  category: "category", cat: "category", team: "team", club: "team",
  stock: "stock", qty: "stock", quantity: "stock", inventory: "stock",
  description: "description", desc: "description", details: "description",
  image: "imageUrl", image_url: "imageUrl", photo: "imageUrl", img: "imageUrl",
  badge: "badge", tags: "tags", tag: "tags",
};

async function csvToProducts(
  apiKey: string, csvText: string, cats: string[]
): Promise<{ products: PendingProduct[]; skipped: number; error?: string }> {
  const rows = parseCsv(csvText.slice(0, 200_000));
  if (rows.length < 2) return { products: [], skipped: 0, error: "CSV needs a header row plus at least one product row." };
  const headers = rows[0].map((h) => h.toLowerCase().trim());
  let mapping: Record<number, string> = {};
  headers.forEach((h, i) => { if (HEADER_MAP[h]) mapping[i] = HEADER_MAP[h]; });
  const fields = new Set(Object.values(mapping));
  if (!fields.has("name") || !fields.has("price")) {
    // Ask AI to map unfamiliar columns.
    const aiState = { quota: false };
    const ai = await geminiJson(apiKey, [{ text:
      `Map these CSV headers to fields name, price, oldPrice, category, team, stock, description, imageUrl, badge, tags. ` +
      `Headers: ${JSON.stringify(headers)}. Sample row: ${JSON.stringify(rows[1])}. ` +
      `Return ONLY JSON {"mapping":{"0":"name","1":"price"}} using column indexes, omit unknown columns.` }], aiState);
    const m = (ai?.mapping ?? {}) as Record<string, string>;
    mapping = {};
    Object.entries(m).forEach(([i, f]) => { if (typeof f === "string") mapping[Number(i)] = f; });
    const f2 = new Set(Object.values(mapping));
    if (!f2.has("name") || !f2.has("price"))
      return { products: [], skipped: 0, error: aiState.quota ? AI_QUOTA_MESSAGE : "Could not find name and price columns in this CSV. Use headers like: name, price, category, stock." };
  }
  const products: PendingProduct[] = [];
  let skipped = 0;
  for (const row of rows.slice(1, 51)) {
    const get = (field: string) => {
      const idx = Object.entries(mapping).find(([, f]) => f === field)?.[0];
      return idx !== undefined ? (row[Number(idx)] ?? "") : "";
    };
    const name = get("name").slice(0, 160);
    const price = num(get("price"));
    if (!name || !price || price <= 0) { skipped++; continue; }
    const wantedCat = get("category");
    const category = cats.find((c) => c.toLowerCase() === wantedCat.toLowerCase()) ?? "Club Jerseys";
    products.push({
      name, team: get("team").slice(0, 80), category,
      description: get("description").slice(0, 600),
      tags: get("tags").split(/[;|]/).map((t) => t.trim()).filter(Boolean).slice(0, 10),
      badge: get("badge").slice(0, 30), price: Math.round(price),
      stock: Math.max(0, Math.round(num(get("stock")) ?? 0)),
      imageUrl: /^https?:\/\//.test(get("imageUrl")) ? get("imageUrl").slice(0, 500) : "",
    });
  }
  if (rows.length > 51) skipped += rows.length - 51;
  return { products, skipped };
}

// -------------------------------------------------------------------- POST
export async function POST(request: NextRequest) {
  const { role, email } = await currentTeamRole();
  if (!email) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!role)
    return NextResponse.json({ error: "Only the store team can use the Admin AI." }, { status: 403 });
  const sb = serverSupabase();
  if (!sb) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  if (rateLimited(email))
    return NextResponse.json({ error: "Too many requests — wait a minute." }, { status: 429 });

  let body: {
    message?: string;
    history?: Array<{ role: string; text: string }>;
    confirm?: { tool: string; args: Args };
    confirmProducts?: PendingProduct[];
    images?: Array<{ dataUrl: string; fileName?: string }>;
    csv?: { text: string; fileName?: string };
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const message = str(body.message, 1000);
  const bangla = isBangla(message);

  // ---- confirmed destructive action
  if (body.confirm?.tool) {
    const { result } = await execute(sb, role, body.confirm.tool, body.confirm.args ?? {}, true);
    return NextResponse.json({
      reply: result?.ok
        ? (bangla ? "হয়ে গেছে।" : "Done.")
        : (bangla ? "করা যায়নি — নিচে কারণ দেখুন।" : "Could not do it — see the reason below."),
      results: result ? [result] : [],
    });
  }

  // ---- confirmed product drafts (from image / CSV preview)
  if (Array.isArray(body.confirmProducts) && body.confirmProducts.length) {
    const cats = await categoryNames(sb);
    const results: ActionResult[] = [];
    for (const raw of body.confirmProducts.slice(0, 50)) {
      const p: PendingProduct = {
        name: str(raw.name, 160), team: str(raw.team, 80),
        category: cats.find((c) => c.toLowerCase() === str(raw.category).toLowerCase()) ?? "Club Jerseys",
        description: str(raw.description, 600),
        tags: Array.isArray(raw.tags) ? raw.tags.map((t) => str(t, 40)).filter(Boolean) : [],
        badge: str(raw.badge, 30), price: Math.round(num(raw.price) ?? 0),
        stock: Math.max(0, Math.round(num(raw.stock) ?? 0)),
        imageUrl: str(raw.imageUrl, 600),
      };
      if (!p.name || p.price <= 0) {
        results.push({ tool: "add_product", ok: false, title: p.name || "Product", details: [], error: "Name and a price above 0 are required." });
        continue;
      }
      try {
        const created = await insertProduct(sb, p);
        results.push({
          tool: "add_product", ok: true, title: "Product added", href: `/product/${created.slug}`,
          details: [
            { label: "Name", value: created.name },
            { label: "Price", value: taka(p.price) },
            { label: "Category", value: p.category },
            { label: "Stock", value: String(p.stock) },
          ],
        });
      } catch (e) {
        results.push({ tool: "add_product", ok: false, title: p.name, details: [], error: e instanceof Error ? e.message : "Insert failed." });
      }
    }
    const okCount = results.filter((r) => r.ok).length;
    return NextResponse.json({
      reply: bangla
        ? `${okCount}টা প্রোডাক্ট যোগ হয়েছে।`
        : `${okCount} product${okCount === 1 ? "" : "s"} added to the shop.`,
      results,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey)
    return NextResponse.json(
      { error: "AI key is not set (GEMINI_API_KEY). Add it in Vercel environment variables.", code: "AI_NOT_CONFIGURED" },
      { status: 503 }
    );

  const cats = await categoryNames(sb);

  // ---- CSV import: parse -> preview -> admin confirms in UI
  if (body.csv?.text) {
    const { products, skipped, error } = await csvToProducts(apiKey, body.csv.text, cats);
    if (error) return NextResponse.json({ reply: error, results: [] });
    return NextResponse.json({
      reply: bangla
        ? `CSV থেকে ${products.length}টা প্রোডাক্ট পেয়েছি${skipped ? ` (${skipped}টা বাদ)` : ""}। নিচে দেখে Confirm চাপলেই সব যোগ হবে।`
        : `Found ${products.length} products in the CSV${skipped ? ` (${skipped} skipped)` : ""}. Check below and press Confirm to add them all.`,
      pendingProducts: products,
      pendingKind: "csv",
    });
  }

  // ---- image upload: vision analysis -> draft(s) -> confirm / auto-add
  if (Array.isArray(body.images) && body.images.length) {
    const images = body.images.slice(0, 10);
    // Prices mentioned in the message, e.g. "price 850" / "দাম ৯৫০" / "Tk 1200".
    const latin = message.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
    const prices = Array.from(
      latin.matchAll(/(?:tk|taka|price|dam|দাম)\s*[:=]?\s*(\d{3,6})\b|(\d{3,6})\s*(?:tk|taka|টাকা)\b/gi)
    ).map((m) => Number(m[1] ?? m[2])).filter((n) => n >= 100 && n <= 100000);
    if (!prices.length && /^\d{3,6}$/.test(latin.trim())) prices.push(Number(latin.trim()));
    const stockMatch = latin.match(/(?:stock|qty|quantity)\s*(\d{1,5})/i);
    const drafts: PendingProduct[] = [];
    const errors: ActionResult[] = [];
    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const match = String(img.dataUrl ?? "").match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (!match) {
        errors.push({ tool: "add_product", ok: false, title: img.fileName || "Image", details: [], error: "Unsupported image. Use JPG, PNG or WebP." });
        continue;
      }
      const aiState = { quota: false };
      const ai = await geminiJson(apiKey, [
        { inlineData: { mimeType: match[1], data: match[2] } },
        { text:
          `This is a product photo for JR Sportswear, a Bangladeshi jersey shop. Analyze it and return ONLY JSON:\n` +
          `{"name":"English product name, e.g. 'Argentina Home Jersey' (team + type, no invented season)",` +
          `"team":"club or country or empty","category":"one of: ${cats.join(", ")}",` +
          `"description":"2 short English sentences, no official/authentic claims",` +
          `"tags":["3-5 English search tags"],"badge":"New or empty",` +
          `"suggestedPrice": typical Bangladesh fan-version price in Tk as a number (600-1500)}` +
          (message ? `\nAdmin note: "${message}" — follow it for name/category if given.` : "") },
      ], aiState);
      if (!ai?.name) {
        errors.push({ tool: "add_product", ok: false, title: img.fileName || "Image", details: [], error: aiState.quota ? AI_QUOTA_MESSAGE : "AI could not read this image. Try a clearer photo." });
        continue;
      }
      try {
        const imageUrl = await storeImage(sb, img.dataUrl, img.fileName || "product.jpg");
        const price = prices.length === images.length ? prices[i] : prices[0] ?? Math.round(num(ai.suggestedPrice) ?? 850);
        drafts.push({
          name: str(ai.name, 160), team: str(ai.team, 80),
          category: cats.find((c) => c.toLowerCase() === str(ai.category).toLowerCase()) ?? "Club Jerseys",
          description: str(ai.description, 600),
          tags: Array.isArray(ai.tags) ? ai.tags.map((t) => str(t, 40)).filter(Boolean) : [],
          badge: str(ai.badge, 30), price,
          stock: stockMatch ? Number(stockMatch[1]) : 10,
          imageUrl,
        });
      } catch (e) {
        errors.push({ tool: "add_product", ok: false, title: str(ai.name) || "Image", details: [], error: e instanceof Error ? e.message : "Upload failed." });
      }
    }
    if (!drafts.length)
      return NextResponse.json({
        reply: errors.some((e) => e.error === AI_QUOTA_MESSAGE)
          ? AI_QUOTA_MESSAGE
          : bangla ? "ছবি থেকে প্রোডাক্ট বানানো যায়নি।" : "Could not create products from these images.",
        results: errors,
      });
    // Price given in the message = admin already decided: add directly.
    // No price = show drafts with AI-suggested price for confirmation/edit.
    if (prices.length) {
      const results: ActionResult[] = [...errors];
      for (const p of drafts) {
        try {
          const created = await insertProduct(sb, p);
          results.push({
            tool: "add_product", ok: true, title: "Product added", href: `/product/${created.slug}`,
            details: [
              { label: "Name", value: created.name },
              { label: "Price", value: taka(p.price) },
              { label: "Category", value: p.category },
              { label: "Stock", value: String(p.stock) },
            ],
          });
        } catch (e) {
          results.push({ tool: "add_product", ok: false, title: p.name, details: [], error: e instanceof Error ? e.message : "Insert failed." });
        }
      }
      return NextResponse.json({
        reply: bangla ? "ছবি দেখে প্রোডাক্ট যোগ করে দিলাম।" : "Product added from your image.",
        results,
      });
    }
    return NextResponse.json({
      reply: bangla
        ? "ছবি দেখে প্রোডাক্ট সাজিয়েছি, AI দাম সাজেস্ট করেছে। দাম ঠিক থাকলে Confirm চাপুন, চাইলে দাম বদলে নিন।"
        : "I analyzed the image and suggested a price. Edit the price if needed, then press Confirm to add.",
      pendingProducts: drafts,
      pendingKind: "image",
      results: errors,
    });
  }

  if (!message)
    return NextResponse.json({ error: "Empty message." }, { status: 400 });

  // ---- text command: structured intent
  const [{ data: productRows }, { data: orderRows }] = await Promise.all([
    sb.from("products").select("name, category, price, stock, is_active")
      .order("created_at", { ascending: false }).limit(50),
    sb.from("orders").select("order_code, status, total")
      .order("created_at", { ascending: false }).limit(20),
  ]);
  const history = (body.history ?? []).slice(-8)
    .map((h) => `${h.role === "user" ? "Admin" : "Assistant"}: ${str(h.text, 300)}`)
    .join("\n");

  const prompt = `You are the Admin AI Assistant for JR Sportswear (Bangladeshi jersey shop). The store ${role} tells you what to do in Bangla, Banglish (Roman Bangla) or English. Decide the actions and return ONLY JSON:
{"reply":"short reply in the SAME language/script as the admin's last message","actions":[{"tool":"...","args":{...}}]}

TOOLS:
- add_product {name, price, category, stock, team, description, badge, featured} — price in Tk required; if name or price missing, actions=[] and reply asks for it.
- update_product {product (name), price?, stock?, stock_delta?} — stock_delta for "add 5 stock / stock baraw".
- set_product_visibility {product, visible (true=show, false=hide)}
- create_coupon {code, type ("percent"|"fixed"), value, min_order, max_uses, expires_days}
- change_order_status {order_code, status (pending|confirmed|shipped|delivered|cancelled)}
- add_category {name, note}
- sales_summary {days}
- search_products {query}
- list_orders {status?}

RULES:
- Categories that exist: ${cats.join(", ")}. Use exact category name.
- Product names must match existing products below when updating/hiding; use the exact name.
- Never invent an order code, price or stock the admin did not give (except description/tags you may write in English).
- Max 5 actions. If the request is a question, use sales_summary/search_products/list_orders or actions=[] with an answer.
- If unclear or missing info, actions=[] and reply asks one short question.
- Reply mirrors language: Bangla script -> Bangla, Banglish -> Banglish, English -> English.
- You cannot delete products/orders, change settings, or manage users — say so if asked.

CURRENT PRODUCTS: ${JSON.stringify(productRows ?? [])}
RECENT ORDERS: ${JSON.stringify(orderRows ?? [])}
${history ? `CONVERSATION:\n${history}\n` : ""}Admin: ${message}`;

  const aiState = { quota: false };
  const ai = await geminiJson(apiKey, [{ text: prompt }], aiState);
  if (!ai)
    return NextResponse.json(
      { error: aiState.quota ? AI_QUOTA_MESSAGE : AI_GENERIC_MESSAGE },
      { status: 502 }
    );
  const actions = Array.isArray(ai.actions) ? ai.actions.slice(0, 5) : [];
  const results: ActionResult[] = [];
  let pending: PendingAction | undefined;
  for (const a of actions as Array<{ tool?: string; args?: Args }>) {
    if (!a?.tool) continue;
    const out = await execute(sb, role, String(a.tool), a.args ?? {}, false);
    if (out.pending) { pending = out.pending; break; }
    if (out.result) results.push(out.result);
  }

  let reply = str(ai.reply, 600);
  if (results.length) {
    // Compose the final reply from real results (model wrote its reply
    // before knowing success/failure).
    const composed = await geminiJson(apiKey, [{ text:
      `Admin said: "${message}". Action results: ${JSON.stringify(results)}. ` +
      `Write a short reply (1-3 sentences) in the SAME language/script as the admin, ` +
      `summarizing what actually happened including numbers. Return ONLY JSON {"reply":"..."}.` }]);
    reply = str(composed?.reply, 600) ||
      results.map((r) => r.ok ? `${r.title}: ${r.details.map((d) => `${d.label} ${d.value}`).join(", ")}` : `${r.title} failed: ${r.error}`).join(" ");
  }
  if (pending && !reply)
    reply = bangla ? "এটা করার আগে নিশ্চিত করুন।" : "Please confirm before I do this.";
  return NextResponse.json({ reply, results, pending });
}
