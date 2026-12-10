import { getSupabase, SUPABASE_NOT_CONFIGURED } from "./supabase";
import { slugify, type Order, type OrderStatus, type Product } from "./types";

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
  image_url: string | null;
  sizes: string[] | null;
  stock: number;
  featured: boolean;
  created_at: string;
}

interface OrderRow {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  address: string;
  area: string | null;
  items: Order["items"];
  subtotal: number;
  delivery_charge: number;
  total: number;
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
  sizes: r.sizes?.length ? r.sizes : ["M", "L", "XL", "XXL"],
  stock: r.stock ?? 0,
  featured: Boolean(r.featured),
  image: r.image_url ?? "",
  createdAt: r.created_at,
});

const toOrder = (r: OrderRow): Order => ({
  id: r.id,
  code: r.order_code,
  customer: r.customer_name,
  phone: r.phone,
  address: r.address,
  area: r.area ?? "",
  payment: r.payment_method === "bKash" ? "bKash" : "Cash on Delivery",
  items: Array.isArray(r.items) ? r.items : [],
  subtotal: r.subtotal,
  deliveryCharge: r.delivery_charge,
  total: r.total,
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
  sizes: string[];
  stock: number;
  featured: boolean;
  image: string;
}

const productPayload = (p: ProductInput) => ({
  name: p.name.trim(),
  slug: slugify(p.name),
  team: p.team.trim() || null,
  category: p.category,
  price: Math.round(p.price),
  old_price: p.oldPrice ? Math.round(p.oldPrice) : null,
  badge: p.badge?.trim() || null,
  description: p.description.trim() || null,
  image_url: p.image.trim() || null,
  sizes: p.sizes,
  stock: Math.max(0, Math.round(p.stock)),
  featured: p.featured,
});

function requireSupabase() {
  const sb = getSupabase();
  if (!sb) throw new Error(SUPABASE_NOT_CONFIGURED);
  return sb;
}

/** All products, featured first then newest. Empty array when unconfigured. */
export async function fetchProducts(): Promise<Product[]> {
  const sb = getSupabase();
  if (!sb) return [];
  const { data, error } = await sb
    .from("products")
    .select("*")
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as ProductRow[]).map(toProduct);
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const sb = requireSupabase();
  const { data, error } = await sb.from("products").insert(productPayload(input)).select().single();
  if (error) throw new Error(error.message);
  return toProduct(data as ProductRow);
}

export async function updateProduct(id: string, input: ProductInput): Promise<Product> {
  const sb = requireSupabase();
  const { data, error } = await sb
    .from("products")
    .update(productPayload(input))
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return toProduct(data as ProductRow);
}

export async function deleteProduct(id: string): Promise<void> {
  const sb = requireSupabase();
  const { error } = await sb.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Upload a product photo to the public `product-images` bucket; returns its public URL. */
export async function uploadProductImage(file: File): Promise<string> {
  const sb = requireSupabase();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await sb.storage.from("product-images").upload(path, file, {
    cacheControl: "31536000",
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);
  return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
}

export interface NewOrder {
  customer: string;
  phone: string;
  address: string;
  area: string;
  payment: Order["payment"];
  items: Order["items"];
  subtotal: number;
  deliveryCharge: number;
  total: number;
}

const makeOrderCode = () => "JR-" + Math.floor(100000 + Math.random() * 900000);

/** Save a real order to Supabase and return it (with its JR- order code). */
export async function createOrder(input: NewOrder): Promise<Order> {
  const sb = requireSupabase();
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await sb
      .from("orders")
      .insert({
        order_code: makeOrderCode(),
        customer_name: input.customer.trim(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        area: input.area,
        items: input.items,
        subtotal: input.subtotal,
        delivery_charge: input.deliveryCharge,
        total: input.total,
        payment_method: input.payment,
        status: "pending",
      })
      .select()
      .single();
    if (!error) return toOrder(data as OrderRow);
    // 23505 = unique violation on order_code: retry with a fresh code.
    if (error.code !== "23505") throw new Error(error.message);
  }
  throw new Error("Could not place the order. Please try again.");
}

/** Look up one order by its code + the phone number used at checkout. */
export async function trackOrder(code: string, phone: string): Promise<Order | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb
    .from("orders")
    .select("*")
    .ilike("order_code", code.trim())
    .eq("phone", phone.trim())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toOrder(data as OrderRow) : null;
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
