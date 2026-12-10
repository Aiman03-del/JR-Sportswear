-- ============================================================================
-- JR Sportswear — Supabase schema
-- Run this whole file once in: Supabase Dashboard > SQL Editor > New query.
-- Safe to re-run (uses "if not exists" / drops policies before recreating).
--
-- SECURITY NOTE (starter level): the admin panel currently uses a simple
-- login gate in the app, so these policies let the anon key write products
-- and update orders. Before real launch with real customers, switch the
-- admin to Supabase Auth and tighten the write policies to authenticated
-- admin users only (see README).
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

create index if not exists products_created_at_idx on public.products (created_at desc);
create index if not exists orders_created_at_idx   on public.orders (created_at desc);
create index if not exists orders_phone_idx        on public.orders (phone);

-- ------------------------------------------------------------ row security
alter table public.products enable row level security;
alter table public.orders   enable row level security;

-- Products: anyone can read (storefront). Writes are anon for now so the
-- admin panel works before Supabase Auth is added — tighten before launch.
drop policy if exists "products public read"   on public.products;
drop policy if exists "products anon insert"   on public.products;
drop policy if exists "products anon update"   on public.products;
drop policy if exists "products anon delete"   on public.products;
create policy "products public read" on public.products
  for select using (true);
create policy "products anon insert" on public.products
  for insert with check (true);
create policy "products anon update" on public.products
  for update using (true) with check (true);
create policy "products anon delete" on public.products
  for delete using (true);

-- Orders: customers insert at checkout and read their order for tracking
-- (app filters by order_code + phone). Admin lists/updates via anon for now.
drop policy if exists "orders public insert" on public.orders;
drop policy if exists "orders public read"   on public.orders;
drop policy if exists "orders anon update"   on public.orders;
create policy "orders public insert" on public.orders
  for insert with check (true);
create policy "orders public read" on public.orders
  for select using (true);
create policy "orders anon update" on public.orders
  for update using (true) with check (true);

-- ------------------------------------------------------- product photo storage
-- Public bucket for admin product-photo uploads.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "product images public read"  on storage.objects;
drop policy if exists "product images anon upload"  on storage.objects;
drop policy if exists "product images anon update"  on storage.objects;
drop policy if exists "product images anon delete"  on storage.objects;
create policy "product images public read" on storage.objects
  for select using (bucket_id = 'product-images');
create policy "product images anon upload" on storage.objects
  for insert with check (bucket_id = 'product-images');
create policy "product images anon update" on storage.objects
  for update using (bucket_id = 'product-images') with check (bucket_id = 'product-images');
create policy "product images anon delete" on storage.objects
  for delete using (bucket_id = 'product-images');
