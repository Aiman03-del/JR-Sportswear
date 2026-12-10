export type Category = "Club Jerseys" | "National Team" | "Retro";

export interface Product {
  id: string;
  name: string;
  team: string;
  category: Category;
  price: number; // BDT
  oldPrice?: number;
  rating: number;
  reviews: number;
  badge?: string;
  description: string;
  sizes: string[];
  stock: number;
  /** Product photo path or URL, e.g. "/images/real-madrid-home.jpg" */
  image: string;
}

export interface CartItem {
  productId: string;
  size: string;
  qty: number;
}

export type OrderStatus = "Pending" | "Confirmed" | "Shipped" | "Delivered" | "Cancelled";

export interface Order {
  id: string;
  customer: string;
  phone: string;
  address: string;
  payment: "Cash on Delivery" | "bKash";
  items: { name: string; size: string; qty: number; price: number }[];
  total: number;
  status: OrderStatus;
  date: string;
}

export const taka = (n: number) => "৳" + n.toLocaleString("en-IN");
