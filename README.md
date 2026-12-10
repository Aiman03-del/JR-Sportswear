# KitCorner BD — Jersey Store Template

A complete jersey e-commerce **template** built with **Next.js (App Router) + React + TypeScript + Tailwind CSS**.
Structure inspired by popular Bangladeshi jersey shops — original brand, copy and generated product photos, ready for your customization.

## Quick Start

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

## Demo Admin Login

- URL: `/admin`
- Email: `admin@demo.com`
- Password: `admin123`

(Shown on the login page too. Replace with real auth before going live.)

## What's Included

**Storefront**
- Smooth Framer Motion animations: hero entrance, scroll-reveal sections/cards, card hover zoom/lift, sliding cart drawer, animated FAQ, marquee announcement bar (respects prefers-reduced-motion)
- Header with search, wishlist & cart, category nav, mobile menu
- Animated hero (generated photo), trust bar, shop-by-category, why-us, how-to-order, FAQ accordion
- Shop grid: category filter + search + sort, discount badges, BDT (৳) prices
- Product page: size selector (M/L/XL/XXL), quantity, wishlist, related products
- Cart drawer with quantity controls and totals
- Demo checkout: COD / bKash, inside/outside Dhaka delivery charge, order success
- Order tracking page (`/track`, demo order `KC-1003`)
- Testimonials, newsletter, full footer

**Admin Panel (`/admin`)**
- Demo login + logout (localStorage session)
- Dashboard: revenue, orders, products, customers, recent orders
- Products: add / edit / delete (with product-photo URL field + live photo preview)
- Orders: list + status change (Pending → Confirmed → Shipped → Delivered)
- Settings placeholder + demo-data reset

## Demo vs Real (important)

Everything is **front-end demo**: products, cart, wishlist and orders live in the
browser's `localStorage`. Admin edits show on the storefront **in the same browser only**.
There is no database, no real payment and no real login security yet.

To go live later, connect a backend (e.g. Supabase free tier):
products/orders tables + Supabase Auth for admin, then replace the functions in
`lib/store.tsx` with API calls — components use `useShop()` and won't need changes.

## Customize Korben Jekhane (where to edit)

| What | File |
|---|---|
| Brand name / logo text | `components/Header.tsx`, `components/Footer.tsx`, `app/layout.tsx` (title) |
| Brand colours | `tailwind.config.ts` (`brand`, `accent`, `sand`) |
| Products (name, price, photo) | `lib/data.ts` → `seedProducts` |
| Product photos | `public/images/` (8 product photos + `hero.jpg`); point `image` in `lib/data.ts` or admin to your file/URL |
| Delivery charge / payment text | `app/checkout/page.tsx`, header top bar |
| Admin demo login | `app/admin/page.tsx` (`DEMO_EMAIL`, `DEMO_PASSWORD`) |
| Testimonials | `lib/data.ts` → `testimonials` |
| Contact / social links | `components/Footer.tsx` |

## Tech Stack

Next.js 14 · React 18 · TypeScript · Tailwind CSS 3 · Framer Motion (animations) · Lucide icons

## Deployment

Live at https://jersey-store-template.vercel.app/ (direct Vercel deploy). Later: push to GitHub and connect the repo in Vercel for auto-deploy on every push.
