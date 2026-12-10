# JR Sportswear — Jersey Store

A jersey e-commerce store built with **Next.js (App Router) + React + TypeScript + Tailwind CSS + Framer Motion**, with **Supabase** as the backend for products, orders and product-photo uploads.

There is **no demo/seed data** in the code: the shop starts empty and fills up as products are added from the admin panel (or directly in Supabase). Cart and wishlist are the visitor's own selections and stay in the browser.

## Quick Start

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL + anon key
npm run dev                  # http://localhost:3000
npm run build                # production build
```

The site also builds and runs with no env vars set — it just shows an empty catalogue and an admin notice until Supabase is connected.

## Supabase Setup (one time)

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase dashboard open **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and run it. This creates:
   - `products` table (name, slug, team, category, price/old_price in BDT, badge, description, image_url, sizes, stock, featured)
   - `orders` table (order_code like `JR-123456`, customer, phone, address, area, items JSON, subtotal/delivery/total, payment method, status)
   - public Storage bucket **`product-images`** for admin photo uploads
   - Row Level Security policies (see the security note below)
3. In **Project Settings → API**, copy the **Project URL** and **anon public key**.
4. Set them as environment variables:
   - Local: `.env.local` (see `.env.example`)
   - Vercel: Project → Settings → Environment Variables →
     `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then redeploy.
5. Open `/admin`, log in, and add products. Photo uploads go to the `product-images` bucket and the public URL is saved on the product. You can also paste any image URL instead.

You can also add/edit products directly in Supabase (**Table Editor → products**); the storefront reads from the same table.

## Admin Panel

- URL: `/admin`
- Temporary login gate (not shown on the login page): `admin@demo.com` / `admin123` — change it in `app/admin/page.tsx` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`), and replace with Supabase Auth before real launch.
- Dashboard: real revenue / orders / products / customers from Supabase (zero when empty)
- Products: add / edit / delete, photo upload to Supabase Storage or image URL, sizes, stock, featured flag
- Orders: list from Supabase, status change (Pending → Confirmed → Shipped → Delivered / Cancelled) — customers see it on Track Order

## Storefront

- Framer Motion animations: hero entrance, scroll-reveal sections/cards, card hover zoom/lift, sliding cart drawer, animated FAQ, marquee announcement bar (respects prefers-reduced-motion)
- Products fetched from Supabase with loading skeleton + clean empty state ("No products yet — new jerseys coming soon")
- Category filter + search + sort, discount badges, BDT (৳) prices
- Product page by slug: size selector, quantity, wishlist, related products
- Checkout saves a real order to Supabase (COD / bKash, ৳60 inside Dhaka / ৳120 outside) and shows the `JR-` order code
- Track Order: look up by order code + mobile number

## Security Note (important)

This is starter-level security: the admin panel uses a simple in-app login gate, so the schema's RLS policies allow the anon key to write products and update orders. **Before taking real orders from the public**, switch the admin to Supabase Auth and tighten the write policies in `supabase/schema.sql` to authenticated admin users only. The anon key itself is safe to expose in the browser — RLS policies are what protect the data.

## Customize Korben Jekhane (where to edit)

| What | File |
|---|---|
| Logo (temporary JR text logo — swap in the real logo here) | `components/Logo.tsx` (put the real file in `public/logo.png`) + favicon `app/icon.svg` |
| Brand name in titles | `app/layout.tsx`, `components/Header.tsx`, `components/Footer.tsx` |
| Brand colours | `tailwind.config.ts` (`brand`, `accent`, `sand`) |
| Products / orders / photos | Supabase via `/admin` (or Table Editor) — not in code |
| Hero + category photos | `public/images/hero.jpg`, `public/images/*.jpg` |
| Delivery charge / payment text | `app/checkout/page.tsx`, header top bar |
| Admin login | `app/admin/page.tsx` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`) |
| FAQ text | `lib/data.ts` |
| Supabase tables/policies | `supabase/schema.sql` |

## Tech Stack

Next.js 14 · React 18 · TypeScript · Tailwind CSS 3 · Framer Motion · Lucide icons · Supabase (Postgres + Storage)

## Deployment

Code lives in GitHub repo **Aiman03-del/JR-Sportswear**. Vercel is connected to that repo, so **pushing to GitHub auto-deploys the live site** — do not deploy to Vercel directly. Remember to set the two Supabase env vars in Vercel first.
