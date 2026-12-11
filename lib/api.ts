import { getSupabase, SUPABASE_NOT_CONFIGURED } from "./supabase";
import { isImageKitConfigured, uploadToImageKit } from "./imagekit";
import { slugify, type CartItem, type Coupon, type Order, type OrderStatus, type Product } from "./types";
import { CATEGORIES as DEFAULT_CATEGORIES, site } from "./site";

// ---------------------------------------------------------------------------
// All product/order data lives in Supabase. Nothing is seeded in code:
// an empty database means an empty shop until products are added in /admin.
// ---------------------------------------------------------------------------

interface ProductRow {
  id: string;
  slug: string;
  name: string;
  team: string | null;
  category: string;
  price: number;
  old_price: number | null;
  badge: string | null;
  description: string | null;
  tags?: string[] | null;
  image_url: string | null;
  sizes: string[] | null;
  stock: number;
  featured: boolean;
  is_active?: boolean | null;
  created_at: string;
}

interface OrderRow {
  id: string;
  order_code: string;
  user_id?: string | null;
  customer_email?: string | null;
  customer_name: string;
  phone: string;
  address: string;
  area: string | null;
  items: Order["items"];
  subtotal: number;
  discount?: number | null;
  coupon_code?: string | null;
  delivery_charge: number;
  total: number;
  courier_name?: string | null;
  tracking_id?: string | null;
  tracking_url?: string | null;
  payment_method: string;
  status: OrderStatus;
  created_at: string;
}

const toProduct = (r: ProductRow): Product => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  team: r.team ?? "",
  category: r.category,
  price: r.price,
  oldPrice: r.old_price ?? undefined,
  badge: r.badge ?? undefined,
  description: r.description ?? "",
  tags: Array.isArray(r.tags) ? r.tags : [],
  sizes: r.sizes?.length ? r.sizes : ["M", "L", "XL", "XXL"],
  stock: r.stock ?? 0,
  featured: Boolean(r.featured),
  isActive: r.is_active !== false,
  image: r.image_url ?? "",
  createdAt: r.created_at,
});

const toOrder = (r: OrderRow): Order => ({
  id: r.id,
  code: r.order_code,
  userId: r.user_id ?? null,
  email: r.customer_email ?? null,
  customer: r.customer_name,
  phone: r.phone,
  address: r.address,
  area: r.area ?? "",
  payment: r.payment_method === "bKash" ? "bKash" : "Cash on Delivery",
  items: Array.isArray(r.items) ? r.items : [],
  subtotal: r.subtotal,
  discount: r.discount ?? 0,
  couponCode: r.coupon_code ?? null,
  deliveryCharge: r.delivery_charge,
  total: r.total,
  courierName: r.courier_name ?? null,
  trackingId: r.tracking_id ?? null,
  trackingUrl: r.tracking_url ?? null,
  status: r.status,
  date: (r.created_at ?? "").slice(0, 10),
});

export interface ProductInput {
  name: string;
  team: string;
  category: string;
  price: number;
  oldPrice?: number;
  badge?: string;
  description: string;
  tags?: string[];
  sizes: string[];
  stock: number;
  featured: boolean;
  isActive?: boolean;
  image: string;
}

const productPayload = (p: ProductInput, slug = slugify(p.name)) => ({
  name: p.name.trim(),
  slug: slug || "product",
  team: p.team.trim() || null,
  category: p.category,
  price: Math.round(p.price),
  old_price: p.oldPrice ? Math.round(p.oldPrice) : null,
  badge: p.badge?.trim() || null,
  description: p.description.trim() || null,
  tags: (p.tags ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 10),
  image_url: p.image.trim() || null,
  sizes: p.sizes,
  stock: Math.max(0, Math.round(p.stock)),
  featured: p.featured,
  is_active: p.isActive ?? true,
});

function requireSupabase() {
  const sb = getSupabase();
  if (!sb) throw new Error(SUPABASE_NOT_CONFIGURED);
  return sb;
}

/** All products, featured first then newest. Empty array when unconfigured. */
export async function fetchProducts(includeHidden = false): Promise<Product[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("products")
    .select("*")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data as ProductRow[]).map(toProduct);
  // Storefront hides is_active=false; admin passes includeHidden.
  return includeHidden ? rows : rows.filter((p) => p.isActive !== false);
}

// Until supabase/schema.sql is re-run, products.tags may not exist yet.
// Saving must not break in the meantime: retry once without tags.
const isMissingTagsColumn = (e: { code?: string; message?: string } | null) =>
  Boolean(e && (e.code === "PGRST204" || e.code === "42703" ||
    /tags|is_active/.test(e.message ?? "") && /column|schema cache/i.test(e.message ?? "")));
const withoutTags = (payload: ReturnType<typeof productPayload>) => {
  const { tags: _tags, is_active: _active, ...rest } = payload;
  return rest;
};

/** Insert a product, suffixing the slug (-2, -3, …) on conflict so bulk
 *  adding many similar jerseys never fails on the unique slug. */
export async function createProduct(input: ProductInput): Promise<Product> {
  const sb = requireSupabase();
  const base = slugify(input.name) || "product";
  for (let attempt = 0; attempt < 20; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${attempt + 1}`;
    let { data, error } = await sb
      .from("products")
      .insert(productPayload(input, slug))
      .select()
      .single();
    if (isMissingTagsColumn(error)) {
      ({ data, error } = await sb
        .from("products")
        .insert(withoutTags(productPayload(input, slug)))
        .select()
        .single());
    }
    if (!error) return toProduct(data as ProductRow);
    // 23505 = unique violation (slug already taken): try next suffix.
    if (error.code !== "23505") throw new Error(error.message);
  }
  throw new Error(`Could not create a unique URL for "${input.name}". Rename it slightly and retry.`);
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  const sb = requireSupabase();
  let { data, error } = await sb
    .from("products")
    .update(productPayload(input))
    .eq("id", id)
    .select()
    .single();
  if (isMissingTagsColumn(error)) {
    ({ data, error } = await sb
      .from("products")
      .update(withoutTags(productPayload(input)))
      .eq("id", id)
      .select()
      .single());
  }
  if (error) throw new Error(error.message);
  return toProduct(data as ProductRow);
}

export async function deleteProduct(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/**
 * Upload an image and return its public URL.
 * ImageKit (3GB storage / 20GB bandwidth free) is preferred when its env
 * vars are set; on any ImageKit failure — or when it is not configured —
 * this falls back to the Supabase Storage `product-images` bucket so
 * uploads keep working either way.
 */
export async function uploadImage(file: File, prefix = "product"): Promise<string> {
  if (isImageKitConfigured) {
    try {
      const folder = prefix === "logo" ? "/jr-sportswear/logo" : prefix === "category" ? "/jr-sportswear/categories" : "/jr-sportswear/products";
      return await uploadToImageKit(file, folder);
    } catch (e) {
      console.warn(
        "ImageKit upload failed, falling back to Supabase Storage:",
        e instanceof Error ? e.message : e
      );
    }
  }
  const sb = requireSupabase();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from("product-images").upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);
  return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

export const uploadProductImage = (file: File) => uploadImage(file, "product");
export const uploadSiteLogo = (file: File) => uploadImage(file, "logo");
export const uploadCategoryImage = (file: File) => uploadImage(file, "category");

// ------------------------------------------------------------- site settings
export interface SiteSettings {
  storeName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  deliveryInsideDhaka: number;
  deliveryOutsideDhaka: number;
  deliveryDays: string;
  announcement: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  logoUrl: string;
  whatsappNumber: string;
  bkashNumber: string;
  nagadNumber: string;
  openingHours: string;
  mapUrl: string;
  shopLocation: string;
  city: string;
}

/** Fallback used until Supabase settings load (or if the table is missing). */
export const defaultSiteSettings: SiteSettings = {
  storeName: site.name,
  tagline: site.tagline,
  phone: site.phone,
  email: site.email,
  address: site.address,
  deliveryInsideDhaka: site.delivery.insideDhaka,
  deliveryOutsideDhaka: site.delivery.outsideDhaka,
  deliveryDays: site.delivery.days,
  announcement: site.announcement,
  facebookUrl: site.social.facebook,
  instagramUrl: site.social.instagram,
  youtubeUrl: site.social.youtube,
  logoUrl: site.logoUrl,
  whatsappNumber: "", bkashNumber: "", nagadNumber: "",
  openingHours: "", mapUrl: "", shopLocation: "", city: "Dhaka",
};

interface SiteSettingsRow {
  store_name: string; tagline: string; phone: string; email: string; address: string;
  delivery_inside_dhaka: number; delivery_outside_dhaka: number; delivery_days: string;
  announcement: string; facebook_url: string; instagram_url: string; youtube_url: string;
  logo_url: string;
  whatsapp_number?: string; bkash_number?: string; nagad_number?: string;
  opening_hours?: string; map_url?: string; shop_location?: string; city?: string;
}

const toSiteSettings = (r: Partial<SiteSettingsRow>): SiteSettings => ({
  storeName: r.store_name || defaultSiteSettings.storeName,
  tagline: r.tagline || defaultSiteSettings.tagline,
  phone: r.phone || "",
  email: r.email || "",
  address: r.address || defaultSiteSettings.address,
  deliveryInsideDhaka: r.delivery_inside_dhaka ?? defaultSiteSettings.deliveryInsideDhaka,
  deliveryOutsideDhaka: r.delivery_outside_dhaka ?? defaultSiteSettings.deliveryOutsideDhaka,
  deliveryDays: r.delivery_days || defaultSiteSettings.deliveryDays,
  announcement: r.announcement || defaultSiteSettings.announcement,
  facebookUrl: r.facebook_url || "",
  instagramUrl: r.instagram_url || "",
  youtubeUrl: r.youtube_url || "",
  logoUrl: r.logo_url || "",
  whatsappNumber: r.whatsapp_number || "",
  bkashNumber: r.bkash_number || "",
  nagadNumber: r.nagad_number || "",
  openingHours: r.opening_hours || "",
  mapUrl: r.map_url || "",
  shopLocation: r.shop_location || "",
  city: r.city || "Dhaka",
});

/** Store settings from Supabase; silently falls back to defaults. */
export async function getSiteSettings(): Promise<SiteSettings> {
  const sb = getSupabase();
  if (!sb) return defaultSiteSettings;
  try {
    const { data, error } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
    if (error || !data) return defaultSiteSettings;
    return toSiteSettings(data as SiteSettingsRow);
  } catch {
    return defaultSiteSettings;
  }
}

/** Save store settings (admin only — enforced by RLS). */
export async function updateSiteSettings(s: SiteSettings): Promise<SiteSettings> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from("site_settings")
    .upsert({
      id: 1,
      store_name: s.storeName.trim(),
      tagline: s.tagline.trim(),
      phone: s.phone.trim(),
      email: s.email.trim(),
      address: s.address.trim(),
      delivery_inside_dhaka: Math.max(0, Math.round(s.deliveryInsideDhaka)),
      delivery_outside_dhaka: Math.max(0, Math.round(s.deliveryOutsideDhaka)),
      delivery_days: s.deliveryDays.trim(),
      announcement: s.announcement.trim(),
      facebook_url: s.facebookUrl.trim(),
      instagram_url: s.instagramUrl.trim(),
      youtube_url: s.youtubeUrl.trim(),
      logo_url: s.logoUrl.trim(),
      whatsapp_number: s.whatsappNumber.trim(),
      bkash_number: s.bkashNumber.trim(),
      nagad_number: s.nagadNumber.trim(),
      opening_hours: s.openingHours.trim(),
      map_url: s.mapUrl.trim(),
      shop_location: s.shopLocation.trim(),
      city: s.city.trim() || "Dhaka",
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return toSiteSettings(data as SiteSettingsRow);
}

export interface NewOrder {
  /** Set when the customer is logged in; omit/null for guest checkout. */
  userId?: string | null;
  email?: string | null;
  customer: string;
  phone: string;
  address: string;
  area: string;
  payment: Order["payment"];
  items: Order["items"];
  subtotal: number;
  discount?: number;
  couponCode?: string | null;
  deliveryCharge: number;
  total: number;
}

const makeOrderCode = () => "JR-" + Math.floor(100000 + Math.random() * 900000);

/** Save a real order to Supabase and return it (with its JR- order code).
 *  No .select() after insert: RLS only lets the owner/admin read orders,
 *  so a guest insert cannot read its own row back. The code is generated
 *  here, so the returned order is built from the input. */
export async function createOrder(input: NewOrder): Promise<Order> {
  const sb = requireSupabase();
  const discount = Math.max(0, Math.round(input.discount ?? 0));
  const couponCode = input.couponCode?.trim().toUpperCase() || null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = makeOrderCode();
    const payload: Record<string, unknown> = {
      order_code: code,
      user_id: input.userId ?? null,
      customer_email: input.email?.trim().toLowerCase() || null,
      customer_name: input.customer.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      area: input.area,
      items: input.items,
      subtotal: input.subtotal,
      discount,
      coupon_code: couponCode,
      delivery_charge: input.deliveryCharge,
      total: input.total,
      payment_method: input.payment,
      status: "pending",
    };
    let { error } = await sb.from("orders").insert(payload);
    // Until supabase/delta-2026-12-11.sql is run, discount/coupon_code may
    // not exist. Without a coupon, retry without them so checkout keeps
    // working; with a coupon, fail loudly instead of charging full price.
    if (error && isMissingColumn(error, "discount|coupon_code")) {
      if (couponCode)
        throw new Error("Coupon codes are not set up in the database yet. Remove the coupon or contact the shop.");
      const { discount: _d, coupon_code: _c, ...rest } = payload;
      ({ error } = await sb.from("orders").insert(rest));
    }
    if (!error) {
      const order: Order = {
        id: code,
        code,
        userId: input.userId ?? null,
        email: input.email ?? null,
        customer: input.customer.trim(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        area: input.area,
        payment: input.payment,
        items: input.items,
        subtotal: input.subtotal,
        discount,
        couponCode,
        deliveryCharge: input.deliveryCharge,
        total: input.total,
        status: "pending",
        date: new Date().toISOString().slice(0, 10),
      };
      notifyOrderEmail(order);
      return order;
    }
    // 23505 = unique violation on order_code: retry with a fresh code.
    if (error.code !== "23505") throw new Error(error.message);
  }
  throw new Error("Could not place the order. Please try again.");
}

/** Fire-and-forget order email (admin + customer). The server route
 *  re-reads the real order from Supabase and no-ops when SMTP env vars
 *  are not configured, so this never blocks or breaks checkout. */
export function notifyOrderEmail(order: Pick<Order, "code" | "phone">): void {
  try {
    fetch("/api/order-notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: order.code, phone: order.phone }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

/** Customer email on order status change. Fire-and-forget from the
 *  admin UI (never blocks the status update); resolves with the server
 *  result so the UI can toast whether the email actually went out.
 *  The server verifies the team session and re-reads the order. */
export async function notifyOrderStatusEmail(
  order: Pick<Order, "id" | "status">
): Promise<{ sent: boolean; configured: boolean; skipped?: string }> {
  try {
    const res = await fetch("/api/order-status-notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: order.id, status: order.status }),
      keepalive: true,
    });
    const data = (await res.json().catch(() => ({}))) as {
      sent?: number; configured?: boolean; skipped?: string;
    };
    return { sent: (data.sent ?? 0) > 0, configured: data.configured !== false, skipped: data.skipped };
  } catch {
    return { sent: false, configured: true };
  }
}

const isMissingColumn = (
  e: { code?: string; message?: string } | null,
  cols: string
) =>
  Boolean(e && (e.code === "PGRST204" || e.code === "42703" ||
    new RegExp(cols).test(e.message ?? "") &&
      /column|schema cache/i.test(e.message ?? "")));

/** Guest order tracking via the track_order RPC (security definer):
 *  returns one order only when BOTH code and phone match, so the orders
 *  table itself stays private (owner/admin select only). */
export async function trackOrder(code: string, phone: string): Promise<Order | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.rpc("track_order", {
    p_order_code: code.trim(),
    p_phone: phone.trim(),
  });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as
    | (Omit<OrderRow, "id"> & { id?: string })
    | undefined;
  return row ? toOrder({ ...row, id: row.id ?? row.order_code }) : null;
}

/** Orders belonging to the logged-in customer (RLS: owner or admin). */
export async function fetchMyOrders(userId: string): Promise<Order[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("orders")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as OrderRow[]).map(toOrder);
}

export async function fetchOrders(): Promise<Order[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as OrderRow[]).map(toOrder);
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from("orders").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Admin-only (RLS "orders admin delete"). .select() so a delete blocked
 *  by RLS (0 rows, no error) is reported instead of silently "succeeding". */
export async function deleteOrder(id: string): Promise<void> {
  const sb = requireSupabase();
  const { data, error } = await sb.from("orders").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data?.length)
    throw new Error("Order was not deleted — only an admin can delete orders (check the orders delete policy in Supabase).");
}

// ------------------------------------------- pagination / users / reviews
import type { Profile, ProductReview, ReviewStatus } from "./types";

export interface PageResult<T> {
  rows: T[];
  total: number;
  /** false when the table does not exist yet (schema re-run pending). */
  available: boolean;
}

export interface PageParams {
  page: number; // 1-based
  pageSize: number;
  search?: string;
}

const rangeOf = ({ page, pageSize }: PageParams): [number, number] => [
  (Math.max(1, page) - 1) * pageSize,
  Math.max(1, page) * pageSize - 1,
];

/** Missing table (schema section not run yet) -> graceful empty state. */
const isMissingTable = (error: { code?: string; message?: string } | null) =>
  Boolean(
    error &&
      (error.code === "42P01" ||
        error.code === "PGRST205" ||
        /does not exist|schema cache/i.test(error.message ?? ""))
  );

// Escape PostgREST or() filter syntax in user search text.
const orTerm = (s: string) => s.replace(/[,()*%\\]/g, " ").trim();

export async function fetchProductsPage(
  params: PageParams & { category?: string }
): Promise<PageResult<Product>> {
  const sb = getSupabase();
  if (!sb) return { rows: [], total: 0, available: true };
  let q: any = sb.from("products").select("*", { count: "exact" });
  if (params.category && params.category !== "All") q = q.eq("category", params.category);
  const term = orTerm(params.search ?? "");
  if (term) q = q.or(`name.ilike.%${term}%,team.ilike.%${term}%,slug.ilike.%${term}%`);
  const [from, to] = rangeOf(params);
  const { data, error, count } = await q
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false })
    .range(from, to);
  if (error) throw new Error(error.message);
  return { rows: (data as ProductRow[]).map(toProduct), total: count ?? 0, available: true };
}

export async function fetchOrdersPage(
  params: PageParams & { status?: string }
): Promise<PageResult<Order> & { pending: number; statusCounts: Record<string, number> }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], total: 0, available: true, pending: 0, statusCounts: {} };
  let q: any = sb.from("orders").select("*", { count: "exact" });
  if (params.status && params.status !== "all") q = q.eq("status", params.status);
  const term = orTerm(params.search ?? "");
  if (term) q = q.or(`order_code.ilike.%${term}%,customer_name.ilike.%${term}%,phone.ilike.%${term}%`);
  const [from, to] = rangeOf(params);
  const [{ data, error, count }, countsRes] = await Promise.all([
    q.order("created_at", { ascending: false }).range(from, to),
    sb.from("orders").select("status"),
  ]);
  if (error) throw new Error(error.message);
  const statusCounts: Record<string, number> = {};
  for (const r of (countsRes.data ?? []) as { status: string }[])
    statusCounts[r.status] = (statusCounts[r.status] ?? 0) + 1;
  return {
    rows: (data as OrderRow[]).map(toOrder),
    total: count ?? 0,
    available: true,
    pending: statusCounts.pending ?? 0,
    statusCounts,
  };
}

interface ProfileRow {
  id: string; email: string | null; name: string | null; phone: string | null;
  is_blocked: boolean; blocked_reason: string | null; created_at: string;
}

const toProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  email: r.email ?? "",
  name: r.name ?? "",
  phone: r.phone ?? "",
  isBlocked: Boolean(r.is_blocked),
  blockedReason: r.blocked_reason ?? "",
  createdAt: r.created_at,
});

/** Admin user list (RLS: admin reads all). Empty + available=false until
 *  the profiles schema section has been run in Supabase. */
export async function getProfiles(
  params: PageParams & { filter?: "all" | "active" | "blocked" }
): Promise<PageResult<Profile>> {
  const sb = getSupabase();
  if (!sb) return { rows: [], total: 0, available: false };
  let q: any = sb.from("profiles").select("*", { count: "exact" });
  if (params.filter === "blocked") q = q.eq("is_blocked", true);
  if (params.filter === "active") q = q.eq("is_blocked", false);
  const term = orTerm(params.search ?? "");
  if (term) q = q.or(`name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  const [from, to] = rangeOf(params);
  const { data, error, count } = await q.order("created_at", { ascending: false }).range(from, to);
  if (error) {
    if (isMissingTable(error)) return { rows: [], total: 0, available: false };
    throw new Error(error.message);
  }
  const rows = (data as ProfileRow[]).map(toProfile);
  // Orders count per user on this page.
  if (rows.length) {
    const { data: orderRows } = await sb
      .from("orders")
      .select("user_id")
      .in("user_id", rows.map((r) => r.id));
    const counts = new Map<string, number>();
    for (const o of (orderRows ?? []) as { user_id: string }[])
      counts.set(o.user_id, (counts.get(o.user_id) ?? 0) + 1);
    for (const r of rows) r.ordersCount = counts.get(r.id) ?? 0;
  }
  return { rows, total: count ?? 0, available: true };
}

/** Block/unblock a customer (admin only — RLS + trigger enforce it;
 *  the admin account itself is guarded in the UI). */
export async function setUserBlocked(
  id: string,
  blocked: boolean,
  reason = ""
): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb
    .from("profiles")
    .update({ is_blocked: blocked, blocked_reason: blocked ? reason.trim() || null : null })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

/** Own profile (for blocked notices). Null when missing/unconfigured. */
export async function getMyProfile(userId: string): Promise<Profile | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error || !data) return null;
    return toProfile(data as ProfileRow);
  } catch {
    return null;
  }
}

interface ReviewRow {
  id: string; product_id: string; user_id: string; customer_name: string | null;
  rating: number; comment: string; status: ReviewStatus; created_at: string;
  products?: { name: string; slug: string } | null;
}

const toReview = (r: ReviewRow): ProductReview => ({
  id: r.id,
  productId: r.product_id,
  productName: r.products?.name,
  productSlug: r.products?.slug,
  userId: r.user_id,
  customerName: r.customer_name ?? "Customer",
  rating: r.rating,
  comment: r.comment ?? "",
  status: r.status,
  createdAt: r.created_at,
});

/** Admin review moderation list, newest first. */
export async function getReviewsAdmin(
  params: PageParams & { status?: "all" | ReviewStatus }
): Promise<PageResult<ProductReview>> {
  const sb = getSupabase();
  if (!sb) return { rows: [], total: 0, available: false };
  let q: any = sb
    .from("product_reviews")
    .select("*, products(name, slug)", { count: "exact" });
  if (params.status && params.status !== "all") q = q.eq("status", params.status);
  const term = orTerm(params.search ?? "");
  if (term) q = q.or(`customer_name.ilike.%${term}%,comment.ilike.%${term}%`);
  const [from, to] = rangeOf(params);
  const { data, error, count } = await q.order("created_at", { ascending: false }).range(from, to);
  if (error) {
    if (isMissingTable(error)) return { rows: [], total: 0, available: false };
    throw new Error(error.message);
  }
  return { rows: (data as ReviewRow[]).map(toReview), total: count ?? 0, available: true };
}

export async function moderateReview(id: string, status: ReviewStatus): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from("product_reviews").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteReview(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from("product_reviews").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Approved reviews for the product page. Empty when table missing. */
export async function getProductReviews(productId: string): Promise<ProductReview[]> {
  const sb = getSupabase();
  if (!sb) return [];
  try {
    const { data, error } = await sb
      .from("product_reviews")
      .select("*")
      .eq("product_id", productId)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) return [];
    return (data as ReviewRow[]).map(toReview);
  } catch {
    return [];
  }
}

/** Submit a review as the logged-in customer. RLS forces status=pending
 *  and rejects blocked users; it shows after admin approval. */
export async function submitReview(input: {
  productId: string;
  userId: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from("product_reviews").insert({
    product_id: input.productId,
    user_id: input.userId,
    customer_name: input.customerName.trim() || "Customer",
    rating: Math.min(5, Math.max(1, Math.round(input.rating))),
    comment: input.comment.trim(),
    status: "pending",
  });
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------- newsletter
export interface Subscriber { id: string; email: string; createdAt: string; }

/** Footer newsletter signup. Returns "duplicate" if already subscribed. */
export async function subscribeNewsletter(email: string): Promise<"ok" | "duplicate"> {
  const sb = requireSupabase();
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean))
    throw new Error("Please enter a valid email address.");
  // No .select() here: anon may INSERT but must not read the list (RLS),
  // so we rely on the insert error alone to know it really saved.
  const { error } = await sb.from("newsletter_subscribers")
    .insert({ email: clean });
  if (error) {
    if (error.code === "23505" || /duplicate|unique/i.test(error.message)) return "duplicate";
    if (error.code === "42P01" || error.code === "PGRST205" || /does not exist|schema cache/i.test(error.message))
      throw new Error("Newsletter signup is not set up in the database yet. Please contact the shop.");
    if (error.code === "42501" || /row-level security/i.test(error.message))
      throw new Error("Newsletter signup is blocked by database permissions. Please contact the shop.");
    throw new Error(error.message || "Could not subscribe. Please try again.");
  }
  return "ok";
}

export async function getSubscribers(
  params: PageParams
): Promise<PageResult<Subscriber>> {
  const sb = getSupabase();
  if (!sb) return { rows: [], total: 0, available: false };
  let q: any = sb.from("newsletter_subscribers").select("*", { count: "exact" });
  const term = orTerm(params.search ?? "");
  if (term) q = q.ilike("email", `%${term}%`);
  const [from, to] = rangeOf(params);
  const { data, error, count } = await q.order("created_at", { ascending: false }).range(from, to);
  if (error) {
    if (isMissingTable(error)) return { rows: [], total: 0, available: false };
    throw new Error(error.message);
  }
  return {
    rows: (data as Array<{ id: string; email: string; created_at: string }>)
      .map((r) => ({ id: r.id, email: r.email, createdAt: r.created_at })),
    total: count ?? 0, available: true,
  };
}

export async function deleteSubscriber(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from("newsletter_subscribers").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function exportSubscribersCsv(): Promise<string> {
  const sb = requireSupabase();
  const { data, error } = await sb.from("newsletter_subscribers")
    .select("email,created_at").order("created_at", { ascending: false }).limit(10000);
  if (error) throw new Error(error.message);
  const rows = (data as Array<{ email: string; created_at: string }>)
    .map((r) => `${r.email},${r.created_at}`);
  return ["email,subscribed_at", ...rows].join("\n");
}

// ------------------------------------------------------------- team & FAQs
export interface TeamMember {
  email: string;
  role: "admin" | "staff";
  addedBy: string;
  createdAt: string;
}

export async function getTeam(): Promise<{ rows: TeamMember[]; available: boolean }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], available: false };
  const { data, error } = await sb.from("admins").select("*").order("created_at");
  if (error) {
    if (isMissingTable(error)) return { rows: [], available: false };
    throw new Error(error.message);
  }
  return {
    rows: (data as Array<{ email: string; role: string; added_by: string; created_at: string }>)
      .map((r) => ({
        email: r.email,
        role: r.role === "admin" ? "admin" : "staff",
        addedBy: r.added_by ?? "",
        createdAt: r.created_at,
      })),
    available: true,
  };
}

export async function addTeamMember(email: string, role: "admin" | "staff", addedBy: string) {
  const sb = requireSupabase();
  const { error } = await sb.from("admins")
    .insert({ email: email.trim().toLowerCase(), role, added_by: addedBy });
  if (error) {
    if (error.code === "23505") throw new Error("This email is already on the team.");
    throw new Error(error.message);
  }
}

export async function setTeamRole(email: string, role: "admin" | "staff") {
  const sb = requireSupabase();
  const { error } = await sb.from("admins").update({ role }).eq("email", email);
  if (error) throw new Error(error.message);
}

export async function removeTeamMember(email: string) {
  const sb = requireSupabase();
  const { error } = await sb.from("admins").delete().eq("email", email);
  if (error) throw new Error(error.message);
}

export interface CustomFaq {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isActive: boolean;
}

const toFaq = (r: { id: string; question: string; answer: string; sort_order: number; is_active: boolean }): CustomFaq => ({
  id: r.id, question: r.question, answer: r.answer,
  sortOrder: r.sort_order ?? 0, isActive: r.is_active !== false,
});

/** Active custom FAQs for the storefront (empty until table exists). */
export async function getPublicFaqs(): Promise<CustomFaq[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb.from("faqs")
    .select("id, question, answer, sort_order, is_active, created_at")
    .eq("is_active", true).order("sort_order").order("created_at");
  if (error) {
    // Most likely the faqs table / public-read policy is missing in the
    // live DB (re-run supabase/schema.sql). Auto FAQs still show.
    console.warn("Custom FAQs could not load:", error.message);
    return [];
  }
  return (data as Parameters<typeof toFaq>[0][]).map(toFaq);
}

export async function getAllFaqs(): Promise<{ rows: CustomFaq[]; available: boolean }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], available: false };
  const { data, error } = await sb.from("faqs").select("*")
    .order("sort_order").order("created_at");
  if (error) {
    if (isMissingTable(error)) return { rows: [], available: false };
    throw new Error(error.message);
  }
  return { rows: (data as Parameters<typeof toFaq>[0][]).map(toFaq), available: true };
}

export async function saveFaq(faq: Omit<CustomFaq, "id"> & { id?: string }) {
  const sb = requireSupabase();
  const row = {
    question: faq.question.trim(), answer: faq.answer.trim(),
    sort_order: faq.sortOrder, is_active: faq.isActive,
  };
  const { error } = faq.id
    ? await sb.from("faqs").update(row).eq("id", faq.id)
    : await sb.from("faqs").insert(row);
  if (error) throw new Error(error.message);
}

export async function deleteFaq(id: string) {
  const sb = requireSupabase();
  const { error } = await sb.from("faqs").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

// ------------------------------------------------- coupons / courier / sync
export interface CouponValidation {
  ok: boolean;
  code?: string;
  type?: "percent" | "fixed";
  value?: number;
  discount: number;
  error?: string;
}

/** Validate a coupon at checkout via the validate_coupon RPC (the
 *  coupons table itself is team-read only). The DB trigger recomputes
 *  the discount on insert, so this is display-only. */
export async function validateCoupon(
  code: string,
  subtotal: number,
  email?: string | null
): Promise<CouponValidation> {
  const sb = requireSupabase();
  const { data, error } = await sb.rpc("validate_coupon", {
    p_code: code.trim().toUpperCase(),
    p_subtotal: Math.round(subtotal),
    // Personal (referral/welcome) coupons only validate for their owner.
    p_email: email?.trim().toLowerCase() || null,
  });
  if (error) {
    if (/validate_coupon|does not exist|schema cache/i.test(error.message))
      return { ok: false, discount: 0, error: "Coupon codes are not set up yet. Please contact the shop." };
    throw new Error(error.message);
  }
  const r = (data ?? {}) as Partial<CouponValidation>;
  return { ok: Boolean(r.ok), code: r.code, type: r.type, value: r.value,
           discount: r.discount ?? 0, error: r.error };
}

interface CouponRow {
  id: string; code: string; type: string; value: number; min_order: number;
  max_uses: number | null; used_count: number; expires_at: string | null;
  is_active: boolean; created_at: string;
  owner_email?: string | null; source?: string | null;
}
const toCoupon = (r: CouponRow): Coupon => ({
  id: r.id, code: r.code, type: r.type === "fixed" ? "fixed" : "percent",
  value: r.value, minOrder: r.min_order ?? 0, maxUses: r.max_uses ?? null,
  usedCount: r.used_count ?? 0, expiresAt: r.expires_at ?? null,
  isActive: r.is_active !== false, createdAt: r.created_at,
  ownerEmail: r.owner_email ?? null, source: r.source ?? null,
});

/** Admin/staff coupon list. available=false until the delta SQL is run. */
export async function getCoupons(): Promise<{ rows: Coupon[]; available: boolean }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], available: false };
  const { data, error } = await sb.from("coupons").select("*")
    .order("created_at", { ascending: false });
  if (error) {
    if (isMissingTable(error)) return { rows: [], available: false };
    throw new Error(error.message);
  }
  return { rows: (data as CouponRow[]).map(toCoupon), available: true };
}

export async function saveCoupon(c: Omit<Coupon, "id" | "usedCount" | "createdAt"> & { id?: string }) {
  const sb = requireSupabase();
  const row = {
    code: c.code.trim().toUpperCase(),
    type: c.type,
    value: c.type === "percent"
      ? Math.min(100, Math.max(1, Math.round(c.value)))
      : Math.max(1, Math.round(c.value)),
    min_order: Math.max(0, Math.round(c.minOrder)),
    max_uses: c.maxUses ? Math.max(1, Math.round(c.maxUses)) : null,
    expires_at: c.expiresAt || null,
    is_active: c.isActive,
  };
  const { error } = c.id
    ? await sb.from("coupons").update(row).eq("id", c.id)
    : await sb.from("coupons").insert(row);
  if (error) {
    if (error.code === "23505") throw new Error("A coupon with this code already exists.");
    throw new Error(error.message);
  }
}

export async function deleteCoupon(id: string) {
  const sb = requireSupabase();
  const { data, error } = await sb.from("coupons").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Coupon was not deleted — only an admin can delete coupons.");
}

/** Courier tracking fields on an order (team; RLS orders update). */
export async function updateOrderCourier(
  id: string,
  courier: { courierName: string; trackingId: string; trackingUrl: string }
): Promise<void> {
  const sb = requireSupabase();
  const url = courier.trackingUrl.trim();
  if (url && !/^https?:\/\//i.test(url))
    throw new Error("Tracking URL must start with http:// or https://");
  const { data, error } = await sb.from("orders").update({
    courier_name: courier.courierName.trim() || null,
    tracking_id: courier.trackingId.trim() || null,
    tracking_url: url || null,
  }).eq("id", id).select("id");
  if (error) {
    if (isMissingColumn(error, "courier_name|tracking_id|tracking_url"))
      throw new Error("Courier fields are not set up in the database yet (run supabase/delta-2026-12-11.sql).");
    throw new Error(error.message);
  }
  if (!data?.length) throw new Error("Tracking was not saved — check your team access.");
}

/** Account cart/wishlist sync (user_carts, own-row RLS). Null = none yet
 *  or table not created; callers keep using localStorage either way. */
export async function fetchUserCart(
  userId: string
): Promise<{ cart: CartItem[]; wishlist: string[] } | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb.from("user_carts")
      .select("cart, wishlist").eq("user_id", userId).maybeSingle();
    if (error || !data) return null;
    return {
      cart: Array.isArray(data.cart) ? (data.cart as CartItem[]) : [],
      wishlist: Array.isArray(data.wishlist) ? (data.wishlist as string[]) : [],
    };
  } catch { return null; }
}

export async function saveUserCart(
  userId: string, cart: CartItem[], wishlist: string[]
): Promise<void> {
  const sb = getSupabase();
  if (!sb) return;
  try {
    await sb.from("user_carts").upsert({
      user_id: userId, cart, wishlist, updated_at: new Date().toISOString(),
    });
  } catch {}
}

// ------------------------------------------------------------- referrals
export interface ReferralInfo {
  code: string;
  total: number;
  pending: number;
  earned: number;
  referrals: { name: string; status: "pending" | "earned"; date: string | null; earnedAt: string | null }[];
}

/** Own referral code + pending/earned stats (get_my_referral RPC).
 *  Null until supabase/delta-referral.sql is run. */
export async function getMyReferral(): Promise<ReferralInfo | null> {
  const sb = getSupabase();
  if (!sb) return null;
  try {
    const { data, error } = await sb.rpc("get_my_referral");
    if (error || !data?.ok) return null;
    return {
      code: data.code,
      total: data.total ?? 0,
      pending: data.pending ?? 0,
      earned: data.earned ?? 0,
      referrals: (data.referrals ?? []).map((r: any) => ({
        name: r.name ?? "Friend",
        status: r.status === "earned" ? "earned" : "pending",
        date: r.date ?? null,
        earnedAt: r.earned_at ?? null,
      })),
    };
  } catch {
    return null;
  }
}

/** Claim a referral link after signup/first login. Creates the pending
 *  referral + this user's welcome coupon. The referrer's reward coupon is
 *  created by a DB trigger only when this user places their first order. */
export async function claimReferral(
  refCode: string
): Promise<{ ok: boolean; already?: boolean; coupon?: string | null; error?: string }> {
  const sb = getSupabase();
  if (!sb) return { ok: false, error: "not configured" };
  const { data, error } = await sb.rpc("claim_referral", {
    p_ref_code: refCode.trim().toUpperCase(),
  });
  if (error) return { ok: false, error: error.message };
  return {
    ok: Boolean(data?.ok),
    already: Boolean(data?.already),
    coupon: data?.coupon ?? null,
    error: data?.error,
  };
}

/** Personal coupons owned by this email (welcome + referral rewards).
 *  RLS "coupons own read" limits rows to the logged-in owner. */
export async function getMyCoupons(email: string): Promise<Coupon[]> {
  const sb = getSupabase();
  if (!sb || !email) return [];
  try {
    const { data, error } = await sb
      .from("coupons")
      .select("*")
      .ilike("owner_email", email.trim())
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return (data as CouponRow[]).map(toCoupon);
  } catch {
    return [];
  }
}

// ------------------------------------------------------------- categories

export interface StoreCategory {
  id?: string;
  name: string;
  slug: string;
  note: string;
  image: string;
  sortOrder: number;
  isActive: boolean;
}

export const defaultCategories: StoreCategory[] = DEFAULT_CATEGORIES.map((c, i) => ({
  name: c.name, slug: c.slug, note: c.note, image: c.image, sortOrder: i, isActive: true,
}));

interface CategoryRow {
  id: string; name: string; slug: string; note: string | null;
  image_url: string | null; sort_order: number; is_active: boolean;
}
const toCategory = (r: CategoryRow): StoreCategory => ({
  id: r.id, name: r.name, slug: r.slug, note: r.note ?? "",
  image: r.image_url || "/images/hero.jpg",
  sortOrder: r.sort_order ?? 0, isActive: r.is_active !== false,
});

/** Active categories for storefront; lib/site.ts defaults until delta runs. */
export async function fetchCategories(): Promise<StoreCategory[]> {
  const sb = getSupabase();
  if (!sb) return defaultCategories;
  const { data, error } = await sb.from("categories").select("*")
    .eq("is_active", true).order("sort_order").order("created_at");
  if (error || !data?.length) return defaultCategories;
  return (data as CategoryRow[]).map(toCategory);
}

export async function getAllCategories(): Promise<{ rows: StoreCategory[]; available: boolean }> {
  const sb = getSupabase();
  if (!sb) return { rows: [], available: false };
  const { data, error } = await sb.from("categories").select("*")
    .order("sort_order").order("created_at");
  if (error) {
    if (isMissingTable(error)) return { rows: [], available: false };
    throw new Error(error.message);
  }
  return { rows: (data as CategoryRow[]).map(toCategory), available: true };
}

export async function saveCategory(
  cat: Omit<StoreCategory, "id"> & { id?: string },
  previousName?: string
) {
  const sb = requireSupabase();
  const row = {
    name: cat.name.trim(),
    slug: cat.slug.trim().toLowerCase(),
    note: cat.note.trim(),
    image_url: cat.image.trim() || null,
    sort_order: cat.sortOrder,
    is_active: cat.isActive,
  };
  const { error } = cat.id
    ? await sb.from("categories").update(row).eq("id", cat.id)
    : await sb.from("categories").insert(row);
  if (error) throw new Error(error.message);
  // products.category stores the NAME — keep products attached on rename.
  if (previousName && previousName !== row.name) {
    const { error: pErr } = await sb.from("products")
      .update({ category: row.name }).eq("category", previousName);
    if (pErr) throw new Error(`Category saved, but products could not be moved: ${pErr.message}`);
  }
}

export async function deleteCategory(id: string) {
  const sb = requireSupabase();
  const { error } = await sb.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** How many products use this category name (delete warning). */
export async function countProductsInCategory(name: string): Promise<number> {
  const sb = getSupabase();
  if (!sb) return 0;
  const { count, error } = await sb.from("products")
    .select("id", { count: "exact", head: true }).eq("category", name);
  return error ? 0 : count ?? 0;
}
