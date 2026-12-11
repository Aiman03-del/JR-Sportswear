# JR Sportswear — Jersey Store

A jersey e-commerce store built with **Next.js (App Router) + React + TypeScript + Tailwind CSS + Framer Motion**, with **Supabase** as the backend for products, orders, product-photo uploads and **authentic user login (Google + email/password via Supabase Auth)**.

There is **no demo/seed data** in the code: the shop starts empty and fills up as products are added from the admin panel (or directly in Supabase). Cart and wishlist are the visitor's own selections and stay in the browser.

> **Handing this site to a client?** See **[HANDOVER.md](HANDOVER.md)** (Bangla checklist): what accounts/info to ask the client for, every env var and where to get it, step-by-step setup order, and free-tier limits. The client must use their own Supabase/ImageKit/Vercel accounts.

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
   - `orders` table (order_code like `JR-123456`, customer, phone, address, area, items JSON, subtotal/delivery/total, payment method, status, plus `user_id`/`customer_email` for logged-in customers)
   - public Storage bucket **`product-images`** for admin photo uploads
   - Row Level Security policies + `track_order()` RPC for guest tracking (see Auth & Security below)
3. In **Project Settings → API**, copy the **Project URL** and **anon public key**.
4. Set them as environment variables:
   - Local: `.env.local` (see `.env.example`)
   - Vercel: Project → Settings → Environment Variables →
     `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and
     `NEXT_PUBLIC_ADMIN_EMAIL=ausiaam83@gmail.com`, then redeploy.
5. Set up login providers (next section), then open `/admin`, log in as the
   admin, and add products. Photo uploads go to the `product-images` bucket
   and the public URL is saved on the product. You can also paste any image
   URL instead.

You can also add/edit products directly in Supabase (**Table Editor → products**); the storefront reads from the same table.

## Login (Google + Email) & Admin

Authentic **Supabase Auth** — no demo login anywhere.

- **Customers:** `/login` and `/signup` offer **Continue with Google** and
  **email + password** (with email confirmation and forgot-password reset).
  `/account` shows their profile (Google name/photo) and **My Orders**.
  Header shows Login when logged out, and name/avatar + account menu when
  logged in. **Guest checkout still works** — login is never forced to buy;
  logged-in orders are attached to the account (`orders.user_id`) and show
  in My Orders. To force login before checkout later, gate
  `app/checkout/page.tsx` on `useAuth().user` (one condition + redirect).
- **Admin:** the one admin account is **`ausiaam83@gmail.com`**
  (`NEXT_PUBLIC_ADMIN_EMAIL`). Log in at `/login` (or directly from
  `/admin`) with Google using that Gmail, or sign up with that email +
  password and confirm the email. Only that account can open `/admin`;
  any other logged-in user sees "not authorized". RLS enforces the same
  email in the database, so it is not just a UI gate.
- Dashboard: real revenue / orders / products / customers from Supabase
  (zero when empty). Products: add / edit / delete + photo upload.
  Orders: list + status change — customers see it on Track Order / My Orders.
- **Bulk Add** (`/admin/products/bulk`): drop/select **many jersey photos
  at once** — each becomes an editable row (name auto-suggested from the
  filename, team/category guessed), a toolbar applies category/price/
  stock/sizes to all rows, and **Upload & Publish All** optimizes +
  uploads each photo (ImageKit/Supabase fallback) and inserts all
  products with unique slugs, with per-item + overall progress. Failed
  rows stay editable for retry. **CSV import** (sample template
  downloadable on the page; columns: `name, team, category, price,
  old_price, stock, image_url, description, badge, featured, sizes`)
  creates rows the same way, and **Export CSV** on the Products page
  downloads the current catalogue in that format.
- **AI assist (optional, free):** "AI দিয়ে সাজান" / "AI Fill All" buttons
  (bulk rows + single product form) generate a polished name, team,
  category, badge and a Bangla+English description via **Google Gemini's
  free tier**. Get a free key at <https://aistudio.google.com/apikey>
  and set **`GEMINI_API_KEY`** in Vercel env (server-only, never
  `NEXT_PUBLIC_`; optional `GEMINI_MODEL`, default `gemini-2.5-flash`
  with `gemini-2.0-flash` fallback). The route
  (`app/api/ai/product-assist`) verifies the admin session server-side,
  so only the admin can spend the quota. Without the key the buttons
  show a clear "AI key সেট করা নেই" notice and everything else —
  filename-based names, manual descriptions — keeps working.

### Google OAuth setup (one time, dashboards)

1. **Google Cloud Console** → APIs & Services → Credentials → **Create
   OAuth client ID** (type: Web application). If asked, configure the OAuth
   consent screen first (External, app name "JR Sportswear", support email).
   - Authorized JavaScript origins: `https://jr-sportswear.vercel.app`
     (add `http://localhost:3000` for local dev)
   - Authorized redirect URI (exactly this, with your project ref):
     `https://<project-ref>.supabase.co/auth/v1/callback`
   - Copy the **Client ID** and **Client Secret**.
2. **Supabase Dashboard** → Authentication → Providers → **Google** →
   Enable, paste Client ID + Client Secret, Save.
3. **Supabase Dashboard** → Authentication → URL Configuration:
   - Site URL: `https://jr-sportswear.vercel.app`
   - Redirect URLs (add each):
     - `https://jr-sportswear.vercel.app/auth/callback`
     - `https://jr-sportswear.vercel.app/**` (covers next-page redirects)
     - `http://localhost:3000/auth/callback` (local dev)
4. **Email auth:** Authentication → Providers → **Email** stays enabled;
   keep **Confirm email ON** so signups verify their address (the app shows
   a "check your inbox" message and handles the confirmation link).
   Branded email templates are ready in `supabase/email-templates/` —
   paste each file's HTML into **Authentication → Email Templates** in the
   Supabase Dashboard and set the subject:
   - **Confirm signup** → `confirm-signup.html` — Subject: `Confirm your JR Sportswear account`
   - **Reset password** → `reset-password.html` — Subject: `Reset your JR Sportswear password`
   - **Magic link** → `magic-link.html` — Subject: `Your JR Sportswear sign-in link`
   - **Change email address** → `change-email.html` — Subject: `Confirm your new JR Sportswear email`

   **Where the confirmation link lands:** the email button points to
   Supabase's verify URL (`{{ .ConfirmationURL }}`); after verifying,
   Supabase redirects to the `redirect_to` the app sent at signup, which is
   `<current-site-origin>/auth/callback?next=/account`. Because the app
   builds that from `window.location.origin`, signing up on the live site
   returns to `https://jr-sportswear.vercel.app/auth/callback?next=/account`
   (then `/account`) — never localhost. Localhost only appears if the
   signup itself was done on `http://localhost:3000` during local dev.
   This only works if the live domain is allow-listed above (Site URL +
   Redirect URLs); otherwise Supabase falls back to the Site URL.
5. Test: log in with Google as `ausiaam83@gmail.com` → header shows your
   name/photo and **Admin Panel**; open `/admin` and add a product.


## Route Map (separate slash routes — no hashtag links)

Public:
- `/` home (hero, categories, featured preview, why-us, how-to-order, FAQ preview)
- `/shop` all products (search/sort via `?q=&sort=`)
- `/category/club-jerseys`, `/category/national-team`, `/category/retro`, `/category/shorts`
  (custom category slugs from `lib/site.ts`; unknown slug = 404 page)
- `/product/[slug]` product page by custom slug (old id links still work)
- `/cart`, `/wishlist`, `/checkout`, `/checkout/success?code=JR-…`, `/track`
- `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`
- `/about`, `/contact`, `/faq`, `/shipping-and-returns`, `/privacy-policy`, `/terms`
- Custom 404 (`app/not-found.tsx`), loading skeleton, `sitemap.xml`, `robots.txt`,
  per-route SEO metadata (product metadata comes from the product row)

Private (protected, see below):
- `/account`, `/account/orders`, `/account/settings`
- `/admin` dashboard, `/admin/products`, `/admin/products/new`,
  `/admin/products/[id]/edit`, `/admin/products/bulk`, `/admin/orders`,
  `/admin/users`, `/admin/reviews`, `/admin/settings`
  (shared admin layout/sidebar, real nested routes — not tabs)

## Protected Routes & Security

Three layers, best-practice style:

1. **Middleware** (`middleware.ts`, `@supabase/ssr` cookie session):
   refreshes the Supabase session on every request and blocks private
   routes before the page renders — `/admin/*` requires a signed-in
   session **and** the admin email (logged-out → `/login?next=…`,
   signed-in non-admin → `/account?error=not-authorized`);
   `/account/*` requires a signed-in session. It validates the token
   with `supabase.auth.getUser()`, never trusts the cookie alone.
   With no Supabase env vars it skips gracefully so the site still runs.
2. **Client guards** in the admin/account layouts (second layer).
3. **Supabase RLS** (third layer, the real data protection — below).

Plus: security headers in `next.config.mjs` (nosniff, referrer policy,
frame denial, permissions policy, HSTS; no strict CSP yet because
Supabase/Google/image origins would need careful allow-listing),
safe same-site redirects only (`safeNextPath`, no open redirects),
validated category/product slugs, and only `NEXT_PUBLIC_*` env vars in
client code — never put the service_role key or DB password in the app.

## Storefront

- Framer Motion animations: hero entrance, scroll-reveal sections/cards, card hover zoom/lift, sliding cart drawer, animated FAQ, marquee announcement bar (respects prefers-reduced-motion)
- Products fetched from Supabase with loading skeleton + clean empty state ("No products yet — new jerseys coming soon")
- Category routes + search + sort, discount badges, BDT (৳) prices
- Product page by slug: size selector, quantity, wishlist, related products
- Checkout saves a real order to Supabase (COD / bKash, ৳60 inside Dhaka / ৳120 outside) and shows the `JR-` order code; guest or logged-in
- Track Order: look up by order code + mobile number (secure `track_order` RPC)
- Login / signup / account: Google + email auth, My Orders, forgot-password reset

## Auth & Security

- **RLS is the real protection** (the anon key is safe in the browser):
  products are public-read and **admin-write only**; orders can be inserted
  by guests/customers (never under someone else's `user_id`), read only by
  their owner or the admin, and updated only by the admin; product-photo
  uploads are admin-only. Admin = `is_admin()` in `supabase/schema.sql`
  (email `ausiaam83@gmail.com`, keep in sync with `NEXT_PUBLIC_ADMIN_EMAIL`).
- **Guest tracking tradeoff:** RLS cannot filter by values a visitor types,
  so direct anon select on `orders` is revoked. Instead the
  `track_order(order_code, phone)` security-definer RPC returns limited
  fields for one order only when both match exactly.
- Email confirmation stays ON; password reset goes through
  `/auth/callback` → `/reset-password`.

## User Management, Blocking & Reviews

- **`/admin/users`** — every registered customer (name, email, phone,
  joined date, order count, Active/Blocked status) with search, filter
  and pagination (10/20/50 per page). **Block** (with optional reason)
  or **Unblock** from the table; the admin account itself cannot be
  blocked. Profiles are created automatically on signup
  (`profiles` table + trigger) and existing accounts are backfilled
  when the schema runs.
- **Block behaviour (enforced by RLS, not just UI):** a blocked
  logged-in user cannot place orders or post reviews, and sees a
  blocked notice at checkout, on the product review form and in
  My Account. They can still browse/log in. Guest checkout
  (`user_id` null) is unchanged. Customers can edit their own
  name/phone but a DB trigger stops them changing block status/email.
- **`/admin/reviews`** — review moderation with search/filter/pagination:
  Approve / Reject / Delete, plus **Block reviewer** shortcut.
  Customers submit reviews from the product page (logged-in only,
  star rating + comment); reviews start **pending** and only approved
  ones show on the storefront (with average rating).
- **Pagination:** Users, Reviews, Products and Orders admin lists all
  use server-side Supabase range queries with total counts, page
  numbers, prev/next and a 10/20/50 page-size selector;
  search/filter resets to page 1.
- **Schema re-run required:** after pulling this code, re-run
  `supabase/schema.sql` in Supabase SQL Editor once (safe to re-run)
  to create `profiles` + `product_reviews` and the blocked-user
  policies. Until then the pages show a setup notice and nothing breaks.

## Customize Korben Jekhane (where to edit)

| What | File |
|---|---|
| Logo | Upload in `/admin/settings` (saved to Supabase, used in header/footer/admin). Favicon: `app/icon.svg` |
| Store name, tagline, phone, email, address, delivery charges, announcement, social links, logo | `/admin/settings` (saved in Supabase `site_settings` table; defaults in `lib/site.ts`) |
| Categories + slugs | `lib/site.ts` CATEGORIES |
| Brand colours | `tailwind.config.ts` (`brand`, `accent`, `sand`) |
| Products / orders / photos | Supabase via `/admin` (or Table Editor) — not in code |
| Hero + category photos | `public/images/hero.jpg`, `public/images/*.jpg` |
| Delivery charges | `/admin/settings` (checkout + cart read them) |
| Admin email | `NEXT_PUBLIC_ADMIN_EMAIL` env + `is_admin()` in `supabase/schema.sql` (change both) |
| Login pages / auth logic | `app/login`, `app/signup`, `app/forgot-password`, `app/account/*`, `lib/auth.tsx`, `components/AuthForm.tsx` |
| Add a category | Add it in `lib/site.ts` CATEGORIES (name + custom slug) and in `lib/types.ts` CATEGORIES (admin dropdown) — route `/category/<slug>` appears automatically |
| Add a static page | New folder under `app/` with `page.tsx` using `components/StaticPage.tsx`, then link it in `components/Footer.tsx` |
| Protected routes / security headers | `middleware.ts`, `next.config.mjs` |
| FAQ text | `lib/data.ts` |
| Supabase tables/policies | `supabase/schema.sql` |

## Tech Stack

Next.js 14 · React 18 · TypeScript · Tailwind CSS 3 · Framer Motion ·
React Icons (Feather UI + Font Awesome 6 brand icons, via `components/icons.ts`) ·
Sonner toasts + shadcn-style Dialog/AlertDialog/Button (`components/ui/`) ·
Supabase (Postgres + Storage + Auth)

Product photos are resized to max 1200px and converted to WebP (quality
0.82) in the browser before upload (`lib/image.ts`), so each photo is
~100–300KB.

### Image storage: ImageKit (preferred) + Supabase fallback

Admin photo/logo uploads go to **ImageKit** when its env vars are set —
the free plan gives **3GB storage + 20GB monthly bandwidth** with CDN
delivery and on-the-fly transformations, which beats Supabase free
storage (1GB + 5GB egress) for product photos. Products, orders and
users stay in Supabase; only the image files live on ImageKit, and the
delivered ImageKit URL is saved on the product/settings row.

Set in Vercel (and `.env.local` for local dev, see `.env.example`):

- `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` — e.g. `https://ik.imagekit.io/<id>`
- `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY`
- `IMAGEKIT_PRIVATE_KEY` — **server-only**, never `NEXT_PUBLIC_`. It is
  used only by `app/api/imagekit/auth/route.ts`, which signs one-time
  upload parameters after verifying the signed-in user is the admin
  (`NEXT_PUBLIC_ADMIN_EMAIL`); everyone else gets 401/403.

Uploads land in `/jr-sportswear/products` (logo: `/jr-sportswear/logo`)
and are delivered with `tr=w-1200,q-82,f-auto`. If the ImageKit env
vars are missing or an upload fails, `lib/api.ts` automatically falls
back to the Supabase Storage `product-images` bucket, so the admin
panel keeps working either way. Pasting any image URL in the product
form also still works.

## Deployment

Code lives in GitHub repo **Aiman03-del/JR-Sportswear**. Vercel is connected to that repo, so **pushing to GitHub auto-deploys the live site** — do not deploy to Vercel directly. Remember to set the Supabase env vars in Vercel first, and finish the Google OAuth setup above.

<!-- ImageKit env configured 2026-12-10 -->


Theme: logo palette — black base, cyan #22b8e6, hot pink #dd1c77, yellow #f5b921 (tailwind.config.ts tokens). Default logo: public/logo.jpg.


Custom jersey: /custom-jersey builder; prices in lib/site.ts `customJersey` (basePrice, logoPrice, deliveryDays). Customer chat widget: rule-based by default; set GEMINI_API_KEY in Vercel env for full AI answers (strictly shop topics, Bangla default, mirrors user language).

## Admin accounts (multi-admin)

Two admins: `ausiaam83@gmail.com` and `jahidrana717@gmail.com`. Both can
sign in and manage everything; neither can be blocked. Configured via
`NEXT_PUBLIC_ADMIN_EMAILS` (comma-separated, overrides the old
`NEXT_PUBLIC_ADMIN_EMAIL`) and the `is_admin()` function in
`supabase/schema.sql` — keep both in sync when changing admins.

## Team roles & FAQs

- **Team** (`/admin/admins`, admin-only): add Admins (full access) or
  Staff (products add/edit/bulk, orders + status, reviews, subscribers
  view/export; no settings/team/users/FAQ/product-delete). Staff see a
  "Staff Panel". Members must log in with the exact email added. The two
  seed owners in `NEXT_PUBLIC_ADMIN_EMAILS`/`is_admin()` can never be
  locked out.
- **FAQs**: `/faq` auto-generates delivery/city/payment/custom-jersey/
  contact answers from Settings; admins add custom FAQs at `/admin/faqs`.

<!-- deploy trigger: GEMINI_API_KEY set -->

<!-- redeploy 2 -->

<!-- env activation -->

<!-- deploy -->

<!-- smtp -->
