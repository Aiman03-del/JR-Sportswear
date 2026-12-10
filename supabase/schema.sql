-- ============================================================================
-- JR Sportswear — Supabase schema (products, orders, storage, Auth RLS)
-- Run this whole file in: Supabase Dashboard > SQL Editor > New query.
-- Safe to re-run (uses "if not exists" / drops policies before recreating).
--
-- AUTH MODEL (authentic Supabase Auth — Google + email/password):
--   * Customers sign up / log in (Google or email). Guest checkout works.
--   * The ADMIN is one named account: ausiaam83@gmail.com
--     (app env NEXT_PUBLIC_ADMIN_EMAIL must match the email in is_admin()
--     below — change both together if the admin email ever changes).
--   * Products: public read; insert/update/delete ONLY admin.
--   * Orders: anyone may insert (guest or logged-in, user_id must be
--     their own or null); select ONLY owner (user_id = auth.uid()) or
--     admin; update/delete ONLY admin.
--   * Guest tracking does NOT read the orders table directly: it calls
--     the track_order(order_code, phone) RPC, which returns one order
--     only when both values match.
--   * Storage product-images: public read; write ONLY admin.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- products
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  team        text,
  category    text not null default 'Club Jerseys',
  price       integer not null check (price >= 0),          -- BDT (taka)
  old_price   integer check (old_price is null or old_price >= 0),
  badge       text,
  description text,
  image_url   text,                                          -- Supabase Storage public URL or any image URL
  sizes       text[] not null default array['M','L','XL','XXL'],
  stock       integer not null default 0 check (stock >= 0),
  featured    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------------ orders
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_code      text not null unique,                      -- e.g. JR-123456
  user_id         uuid references auth.users (id) on delete set null,
  customer_email  text,
  customer_name   text not null,
  phone           text not null,
  address         text not null,
  area            text,                                      -- Inside Dhaka / Outside Dhaka
  items           jsonb not null default '[]'::jsonb,        -- [{productId,name,size,qty,price}]
  subtotal        integer not null default 0,                -- BDT
  delivery_charge integer not null default 0,                -- BDT
  total           integer not null default 0,                -- BDT
  payment_method  text not null default 'Cash on Delivery',
  status          text not null default 'pending'
                  check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  created_at      timestamptz not null default now()
);

-- For databases created before Auth was added:
alter table public.orders add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.orders add column if not exists customer_email text;

create index if not exists products_created_at_idx on public.products (created_at desc);
create index if not exists orders_created_at_idx   on public.orders (created_at desc);
create index if not exists orders_phone_idx        on public.orders (phone);
create index if not exists orders_user_id_idx      on public.orders (user_id);

-- ------------------------------------------------------------- admin check
-- The one admin account. Keep in sync with NEXT_PUBLIC_ADMIN_EMAIL.
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') = 'ausiaam83@gmail.com'
$$;

-- ------------------------------------------------------------ row security
alter table public.products enable row level security;
alter table public.orders   enable row level security;

-- Products: storefront reads for everyone; writes admin-only.
drop policy if exists "products public read"   on public.products;
drop policy if exists "products anon insert"   on public.products;
drop policy if exists "products anon update"   on public.products;
drop policy if exists "products anon delete"   on public.products;
drop policy if exists "products admin insert"  on public.products;
drop policy if exists "products admin update"  on public.products;
drop policy if exists "products admin delete"  on public.products;
create policy "products public read" on public.products
  for select using (true);
create policy "products admin insert" on public.products
  for insert to authenticated with check (public.is_admin());
create policy "products admin update" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "products admin delete" on public.products
  for delete to authenticated using (public.is_admin());

-- Orders: guest + logged-in checkout insert (never for someone else's
-- user_id); read own orders or admin; status updates admin-only.
drop policy if exists "orders public insert" on public.orders;
drop policy if exists "orders public read"   on public.orders;
drop policy if exists "orders anon update"   on public.orders;
drop policy if exists "orders owner or admin read" on public.orders;
drop policy if exists "orders admin update"  on public.orders;
drop policy if exists "orders admin delete"  on public.orders;
create policy "orders public insert" on public.orders
  for insert with check (user_id is null or user_id = auth.uid());
create policy "orders owner or admin read" on public.orders
  for select to authenticated
  using (public.is_admin() or user_id = auth.uid());
create policy "orders admin update" on public.orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "orders admin delete" on public.orders
  for delete to authenticated using (public.is_admin());

-- --------------------------------------------------------- guest tracking
-- Security-definer RPC: returns limited fields for ONE order, only when
-- order code AND phone both match. This keeps the orders table private
-- while guest tracking keeps working. (RLS cannot filter by the values
-- a visitor types, which is why this is an RPC and not a select policy.)
create or replace function public.track_order(p_order_code text, p_phone text)
returns table (
  order_code      text,
  customer_name   text,
  phone           text,
  address         text,
  area            text,
  items           jsonb,
  subtotal        integer,
  delivery_charge integer,
  total           integer,
  payment_method  text,
  status          text,
  created_at      timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select o.order_code, o.customer_name, o.phone, o.address, o.area,
         o.items, o.subtotal, o.delivery_charge, o.total,
         o.payment_method, o.status, o.created_at
  from public.orders o
  where lower(o.order_code) = lower(trim(p_order_code))
    and o.phone = trim(p_phone)
  limit 1
$$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;

-- ------------------------------------------------------- product photo storage
-- Public bucket for admin product-photo uploads; writes admin-only.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "product images public read"  on storage.objects;
drop policy if exists "product images anon upload"  on storage.objects;
drop policy if exists "product images anon update"  on storage.objects;
drop policy if exists "product images anon delete"  on storage.objects;
drop policy if exists "product images admin upload" on storage.objects;
drop policy if exists "product images admin update" on storage.objects;
drop policy if exists "product images admin delete" on storage.objects;
create policy "product images public read" on storage.objects
  for select using (bucket_id = 'product-images');
create policy "product images admin upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
create policy "product images admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ------------------------------------------------------------ site settings
-- Single-row store settings edited from /admin/settings (store name,
-- contact, delivery charges, announcement, social links, logo).
-- Public read (storefront shows them); write ONLY admin.
create table if not exists public.site_settings (
  id                    integer primary key default 1 check (id = 1),
  store_name            text not null default 'JR Sportswear',
  tagline               text not null default 'Premium jerseys, honest prices',
  phone                 text not null default '',
  email                 text not null default '',
  address               text not null default '',
  delivery_inside_dhaka integer not null default 60 check (delivery_inside_dhaka >= 0),
  delivery_outside_dhaka integer not null default 120 check (delivery_outside_dhaka >= 0),
  delivery_days         text not null default '2–4 working days',
  announcement          text not null default 'Cash on delivery all over Bangladesh',
  facebook_url          text not null default '',
  instagram_url         text not null default '',
  youtube_url           text not null default '',
  logo_url              text not null default '',
  updated_at            timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

alter table public.site_settings enable row level security;

drop policy if exists "site settings public read"  on public.site_settings;
drop policy if exists "site settings admin insert" on public.site_settings;
drop policy if exists "site settings admin update" on public.site_settings;
create policy "site settings public read" on public.site_settings
  for select using (true);
create policy "site settings admin insert" on public.site_settings
  for insert to authenticated with check (public.is_admin());
create policy "site settings admin update" on public.site_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
