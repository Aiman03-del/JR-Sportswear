-- ============================================================================
-- JR Sportswear — Supabase schema (products, orders, storage, Auth RLS)
-- Run this whole file in: Supabase Dashboard > SQL Editor > New query.
-- Safe to re-run (uses "if not exists" / drops policies before recreating).
--
-- AUTH MODEL (authentic Supabase Auth — Google + email/password):
--   * Customers sign up / log in (Google or email). Guest checkout works.
--   * The ADMINS are two named accounts: ausiaam83@gmail.com and
--     jahidrana717@gmail.com (app env NEXT_PUBLIC_ADMIN_EMAILS must match
--     the emails in is_admin()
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
-- AI Fill search tags (added later; safe on existing databases):
alter table public.products add column if not exists tags text[] not null default '{}';

create index if not exists products_created_at_idx on public.products (created_at desc);
create index if not exists orders_created_at_idx   on public.orders (created_at desc);
create index if not exists orders_phone_idx        on public.orders (phone);
create index if not exists orders_user_id_idx      on public.orders (user_id);

-- ------------------------------------------------------------- admins
-- Admin accounts managed from /admin/admins. The two seed owners are
-- also hard-coded in is_admin() as a fallback, so lockout is impossible
-- even if every row is deleted; added admins live only in this table.
create table if not exists public.admins (
  email      text primary key,
  role       text not null default 'staff' check (role in ('admin', 'staff')),
  added_by   text not null default '',
  created_at timestamptz not null default now()
);
alter table public.admins add column if not exists role text not null default 'staff';
insert into public.admins (email, role, added_by) values
  ('ausiaam83@gmail.com', 'admin', 'seed'),
  ('jahidrana717@gmail.com', 'admin', 'seed')
on conflict (email) do update set role = 'admin';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') in
           ('ausiaam83@gmail.com', 'jahidrana717@gmail.com')
      or exists (
           select 1 from public.admins a
           where a.email = coalesce(lower(auth.jwt() ->> 'email'), '')
             and a.role = 'admin'
         )
$$;

-- Staff can run day-to-day shop work (products, orders, reviews,
-- subscribers) but not settings, team, users or FAQs.
create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
      or exists (
           select 1 from public.admins a
           where a.email = coalesce(lower(auth.jwt() ->> 'email'), '')
         )
$$;

alter table public.admins enable row level security;
drop policy if exists "admins admin read"   on public.admins;
drop policy if exists "admins admin insert" on public.admins;
drop policy if exists "admins admin update" on public.admins;
drop policy if exists "admins admin delete" on public.admins;
create policy "admins admin read" on public.admins
  for select to authenticated
  using (public.is_admin() or email = coalesce(lower(auth.jwt() ->> 'email'), ''));
create policy "admins admin insert" on public.admins
  for insert to authenticated with check (public.is_admin());
create policy "admins admin update" on public.admins
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins admin delete" on public.admins
  for delete to authenticated using (public.is_admin());

-- Custom FAQs shown on /faq under the auto-generated ones.
create table if not exists public.faqs (
  id         uuid primary key default gen_random_uuid(),
  question   text not null,
  answer     text not null,
  sort_order int not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.faqs enable row level security;
drop policy if exists "faqs public read"  on public.faqs;
drop policy if exists "faqs admin write"  on public.faqs;
create policy "faqs public read" on public.faqs
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "faqs admin write" on public.faqs
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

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
  for insert to authenticated with check (public.is_staff_or_admin());
create policy "products admin update" on public.products
  for update to authenticated using (public.is_staff_or_admin()) with check (public.is_staff_or_admin());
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
  using (public.is_staff_or_admin() or user_id = auth.uid());
create policy "orders admin update" on public.orders
  for update to authenticated using (public.is_staff_or_admin()) with check (public.is_staff_or_admin());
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
  with check (bucket_id = 'product-images' and public.is_staff_or_admin());
create policy "product images admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and public.is_staff_or_admin())
  with check (bucket_id = 'product-images' and public.is_staff_or_admin());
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
  whatsapp_number       text not null default '',
  bkash_number          text not null default '',
  nagad_number          text not null default '',
  opening_hours         text not null default '',
  map_url               text not null default '',
  shop_location         text not null default '',
  city                  text not null default 'Dhaka',
  updated_at            timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict (id) do nothing;
-- Added later (safe on existing databases):
alter table public.site_settings add column if not exists whatsapp_number text not null default '';
alter table public.site_settings add column if not exists bkash_number text not null default '';
alter table public.site_settings add column if not exists nagad_number text not null default '';
alter table public.site_settings add column if not exists opening_hours text not null default '';
alter table public.site_settings add column if not exists map_url text not null default '';
alter table public.site_settings add column if not exists shop_location text not null default '';
alter table public.site_settings add column if not exists city text not null default 'Dhaka';

-- Newsletter subscribers (footer signup): anyone may subscribe,
-- only the admin can read/delete the list.
create table if not exists public.newsletter_subscribers (
  id         uuid primary key default gen_random_uuid(),
  email      text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists newsletter_created_at_idx on public.newsletter_subscribers (created_at desc);
alter table public.newsletter_subscribers enable row level security;
drop policy if exists "newsletter public insert" on public.newsletter_subscribers;
drop policy if exists "newsletter admin read" on public.newsletter_subscribers;
drop policy if exists "newsletter admin delete" on public.newsletter_subscribers;
create policy "newsletter public insert" on public.newsletter_subscribers
  for insert to anon, authenticated with check (true);
create policy "newsletter admin read" on public.newsletter_subscribers
  for select to authenticated using (public.is_staff_or_admin());
create policy "newsletter admin delete" on public.newsletter_subscribers
  for delete to authenticated using (public.is_admin());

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

-- ------------------------------------------------- user management + reviews
-- Profiles mirror auth.users so the admin can see customers and block
-- misbehaving accounts. A blocked logged-in user cannot place orders or
-- post reviews (enforced in RLS below, not just in the UI). Guest
-- checkout (user_id null) still works. Reviews start as 'pending' and
-- only show on the storefront after admin approval in /admin/reviews.
create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  email          text,
  name           text,
  phone          text,
  is_blocked     boolean not null default false,
  blocked_reason text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.product_reviews (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  customer_name text,
  rating        integer not null check (rating between 1 and 5),
  comment       text not null default '',
  status        text not null default 'pending'
                check (status in ('pending','approved','rejected')),
  created_at    timestamptz not null default now()
);

create index if not exists profiles_created_at_idx on public.profiles (created_at desc);
create index if not exists product_reviews_product_idx on public.product_reviews (product_id, status, created_at desc);
create index if not exists product_reviews_status_idx on public.product_reviews (status, created_at desc);

-- Blocked check as security definer: policies on orders/product_reviews
-- can call it without RLS recursion on profiles.
create or replace function public.is_blocked(p_user_id uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select p.is_blocked from public.profiles p where p.id = p_user_id),
    false
  )
$$;
revoke all on function public.is_blocked(uuid) from public;
grant execute on function public.is_blocked(uuid) to anon, authenticated;

-- New signup -> profile row (name/phone from auth metadata).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill accounts created before this section existed.
insert into public.profiles (id, email, name, phone, created_at)
select
  u.id, u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
  u.raw_user_meta_data ->> 'phone',
  u.created_at
from auth.users u
on conflict (id) do nothing;

-- A customer may edit own name/phone, but never unblock themselves or
-- change email/id: only the admin may change those columns.
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.is_blocked is distinct from old.is_blocked
       or new.blocked_reason is distinct from old.blocked_reason
       or new.email is distinct from old.email
       or new.id is distinct from old.id then
      raise exception 'Only the admin can change block status or email';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists protect_profile_columns on public.profiles;
create trigger protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

alter table public.profiles enable row level security;
alter table public.product_reviews enable row level security;

drop policy if exists "profiles own or admin read" on public.profiles;
drop policy if exists "profiles own or admin update" on public.profiles;
drop policy if exists "profiles admin insert" on public.profiles;
drop policy if exists "profiles admin delete" on public.profiles;
create policy "profiles own or admin read" on public.profiles
  for select to authenticated
  using (public.is_admin() or id = auth.uid());
create policy "profiles own or admin update" on public.profiles
  for update to authenticated
  using (public.is_admin() or id = auth.uid())
  with check (public.is_admin() or id = auth.uid());
create policy "profiles admin insert" on public.profiles
  for insert to authenticated with check (public.is_admin());
create policy "profiles admin delete" on public.profiles
  for delete to authenticated using (public.is_admin());

drop policy if exists "reviews approved public read" on public.product_reviews;
drop policy if exists "reviews own or admin read" on public.product_reviews;
drop policy if exists "reviews customer insert" on public.product_reviews;
drop policy if exists "reviews admin update" on public.product_reviews;
drop policy if exists "reviews admin delete" on public.product_reviews;
create policy "reviews approved public read" on public.product_reviews
  for select using (status = 'approved');
create policy "reviews own or admin read" on public.product_reviews
  for select to authenticated
  using (public.is_staff_or_admin() or user_id = auth.uid());
create policy "reviews customer insert" on public.product_reviews
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and not public.is_blocked(auth.uid())
  );
create policy "reviews admin update" on public.product_reviews
  for update to authenticated using (public.is_staff_or_admin()) with check (public.is_staff_or_admin());
create policy "reviews admin delete" on public.product_reviews
  for delete to authenticated using (public.is_staff_or_admin());

-- Blocked logged-in users cannot place orders. Guest checkout
-- (user_id null) is unchanged.
drop policy if exists "orders public insert" on public.orders;
create policy "orders public insert" on public.orders
  for insert with check (
    user_id is null
    or (user_id = auth.uid() and not public.is_blocked(auth.uid()))
  );
