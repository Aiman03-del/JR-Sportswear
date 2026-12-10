import type { Order, Product } from "./types";

// ---------------------------------------------------------------------------
// CATALOGUE — a small, curated set of 8 jerseys with matching studio photos
// in /public/images. Edit names/prices here, or manage products in /admin.
// Prices are in BDT (৳).
// ---------------------------------------------------------------------------
const S = ["M", "L", "XL", "XXL"];
const desc = (team: string) =>
  `Premium player-version ${team} jersey in breathable, sweat-wicking fabric with a slim athletic fit. ` +
  `Imported quality, checked before dispatch. Cash on delivery available all over Bangladesh.`;

export const seedProducts: Product[] = [
  { id: "bd-home", name: "Bangladesh Home Jersey 2026 — Player Version", team: "Bangladesh", category: "National Team", price: 1150, oldPrice: 1550, rating: 4.9, reviews: 212, badge: "Best Seller", description: desc("Bangladesh home"), sizes: S, stock: 48, image: "/images/bangladesh-home.jpg" },
  { id: "rma-home", name: "Real Madrid Home Premium Jersey 2026-27", team: "Real Madrid", category: "Club Jerseys", price: 1450, oldPrice: 1850, rating: 4.9, reviews: 341, badge: "Hot", description: desc("Real Madrid home"), sizes: S, stock: 60, image: "/images/real-madrid-home.jpg" },
  { id: "bar-home", name: "FC Barcelona Home Premium Jersey 2026-27", team: "Barcelona", category: "Club Jerseys", price: 1450, oldPrice: 1850, rating: 4.8, reviews: 264, description: desc("Barcelona home"), sizes: S, stock: 55, image: "/images/barcelona-home.jpg" },
  { id: "arg-home", name: "Argentina Home Premium Jersey 2026", team: "Argentina", category: "National Team", price: 1450, oldPrice: 1850, rating: 5.0, reviews: 402, badge: "Best Seller", description: desc("Argentina home"), sizes: S, stock: 70, image: "/images/argentina-home.jpg" },
  { id: "bra-home", name: "Brazil Home Premium Jersey 2026", team: "Brazil", category: "National Team", price: 1450, oldPrice: 1850, rating: 4.9, reviews: 356, description: desc("Brazil home"), sizes: S, stock: 64, image: "/images/brazil-home.jpg" },
  { id: "ars-home", name: "Arsenal Home Premium Jersey 2026-27", team: "Arsenal", category: "Club Jerseys", price: 1350, oldPrice: 1750, rating: 4.7, reviews: 143, badge: "New", description: desc("Arsenal home"), sizes: S, stock: 33, image: "/images/arsenal-home.jpg" },
  { id: "mia-home", name: "Inter Miami Home Premium Jersey 2026-27", team: "Inter Miami", category: "Club Jerseys", price: 1490, oldPrice: 1900, rating: 4.8, reviews: 198, badge: "Hot", description: desc("Inter Miami home"), sizes: S, stock: 39, image: "/images/inter-miami-home.jpg" },
  { id: "mil-retro", name: "AC Milan Retro Home Jersey — Classic Edition", team: "AC Milan", category: "Retro", price: 1250, oldPrice: 1600, rating: 4.9, reviews: 156, badge: "Retro", description: desc("AC Milan retro"), sizes: S, stock: 22, image: "/images/ac-milan-retro.jpg" },
];

export const seedOrders: Order[] = [
  { id: "KC-1005", customer: "Rahim Uddin", phone: "01712-345678", address: "Mirpur 10, Dhaka", payment: "Cash on Delivery", items: [{ name: "Real Madrid Home Premium Jersey 2026-27", size: "L", qty: 1, price: 1450 }], total: 1510, status: "Pending", date: "2026-12-10" },
  { id: "KC-1004", customer: "Tanvir Hasan", phone: "01819-223344", address: "Agrabad, Chattogram", payment: "bKash", items: [{ name: "Argentina Home Premium Jersey 2026", size: "XL", qty: 2, price: 1450 }], total: 2960, status: "Confirmed", date: "2026-12-09" },
  { id: "KC-1003", customer: "Arif Chowdhury", phone: "01675-889900", address: "Zindabazar, Sylhet", payment: "Cash on Delivery", items: [{ name: "Bangladesh Home Jersey 2026 — Player Version", size: "M", qty: 1, price: 1150 }], total: 1210, status: "Shipped", date: "2026-12-08" },
  { id: "KC-1002", customer: "Naim Islam", phone: "01911-556677", address: "Uttara Sector 7, Dhaka", payment: "bKash", items: [{ name: "FC Barcelona Home Premium Jersey 2026-27", size: "L", qty: 1, price: 1450 }], total: 1510, status: "Delivered", date: "2026-12-07" },
  { id: "KC-1001", customer: "Sakib Rahman", phone: "01521-334455", address: "Khulna Sadar, Khulna", payment: "Cash on Delivery", items: [{ name: "Brazil Home Premium Jersey 2026", size: "XXL", qty: 1, price: 1450 }], total: 1510, status: "Delivered", date: "2026-12-06" },
];

export const testimonials = [
  { name: "Mehedi H.", place: "Dhaka", text: "Premium jersey at an affordable price. The fabric and stitching feel way above what I paid.", rating: 5 },
  { name: "Fahim R.", place: "Chattogram", text: "Alhamdulillah, jersey quality 100/100. Delivered in two days, size was perfect.", rating: 5 },
  { name: "Shakil A.", place: "Rajshahi", text: "The club logo is high quality, not a cheap sticker. For this price it is a great deal. Highly recommend!", rating: 5 },
  { name: "Imran K.", place: "Sylhet", text: "Ordered the Argentina home jersey. Colour and fit are excellent, will order again.", rating: 4 },
];

export const faqs = [
  { q: "How do I order?", a: "Pick your jersey and size, add it to the cart and check out with your name, mobile number and address. We call to confirm, then dispatch. No advance payment needed for cash on delivery." },
  { q: "What are the delivery charges and times?", a: "Inside Dhaka ৳60, outside Dhaka ৳120. Delivery usually takes 2-4 working days anywhere in Bangladesh." },
  { q: "Which payment methods do you accept?", a: "Cash on delivery and bKash. For bKash, place the order first and we will share the number on the confirmation call." },
  { q: "What if the size doesn't fit?", a: "Unused jerseys can be exchanged for another size within 7 days of delivery. Keep the packaging intact and message us with your order ID." },
  { q: "How do I choose my size?", a: "M = chest 38in, L = 40in, XL = 42in, XXL = 44in. Player-version jerseys have a slim athletic fit — if you prefer a relaxed fit, take one size up." },
];
