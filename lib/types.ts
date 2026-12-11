// Category names stored in Supabase. URL slugs live in lib/site.ts.
export const CATEGORIES = ["Club Jerseys", "National Team", "Retro", "Shorts"] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Product {
  id: string;
  slug: string;
  name: string;
  team: string;
  category: string;
  price: number; // BDT
  oldPrice?: number;
  badge?: string;
  description: string;
  tags?: string[];
  sizes: string[];
  stock: number;
  featured: boolean;
  /** false = hidden from storefront (products.is_active). */
  isActive?: boolean;
  /** Product photo URL (Supabase Storage public URL or any image URL/path) */
  image: string;
  createdAt?: string;
}

export interface Customization {
  /** "builder" = designed on site; "upload" = customer uploaded their own design. */
  mode?: "builder" | "upload";
  style: string;
  bodyColor?: string;
  sleeveColor?: string;
  trimColor?: string;
  collar?: string;
  customerName?: string;
  number?: string;
  frontText?: string;
  logoUrl?: string;
  /** Upload mode: compressed JPEG data URLs, [front, back?]. */
  designImages?: string[];
  notes?: string;
  phone?: string;
  summary: string;
}

export interface CartItem {
  productId: string;
  size: string;
  qty: number;
  /** Present for custom-jersey items (productId is a unique custom-* id). */
  custom?: { name: string; price: number; image: string; customization: Customization };
}

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];

export const statusLabel = (s: OrderStatus) => s.charAt(0).toUpperCase() + s.slice(1);

export interface OrderItem {
  productId?: string;
  name: string;
  size: string;
  qty: number;
  price: number;
  customization?: Customization;
}

export interface Order {
  id: string;
  code: string;
  /** Supabase Auth user id when ordered while logged in (null for guest orders) */
  userId?: string | null;
  email?: string | null;
  customer: string;
  phone: string;
  address: string;
  area: string;
  payment: "Cash on Delivery" | "bKash";
  items: OrderItem[];
  subtotal: number;
  discount?: number;
  couponCode?: string | null;
  deliveryCharge: number;
  total: number;
  courierName?: string | null;
  trackingId?: string | null;
  trackingUrl?: string | null;
  status: OrderStatus;
  date: string;
}

export const taka = (n: number) => "Tk " + n.toLocaleString("en-IN");

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export interface Profile {
  id: string;
  email: string;
  name: string;
  phone: string;
  isBlocked: boolean;
  blockedReason: string;
  createdAt: string;
  ordersCount?: number;
}

export type ReviewStatus = "pending" | "approved" | "rejected";

export interface ProductReview {
  id: string;
  productId: string;
  productName?: string;
  productSlug?: string;
  userId: string;
  customerName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt?: string;
  /** Personal coupon: only usable by this email (referral/welcome). */
  ownerEmail?: string | null;
  source?: string | null;
}
