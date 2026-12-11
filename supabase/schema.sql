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

-- ============================================================================
-- Delta 2026-12-11 (same as supabase/delta-2026-12-11.sql): coupons,
-- courier tracking, account cart sync, extended track_order.
-- ============================================================================
-- ------------------------------------------------------------ order fields
alter table public.orders add column if not exists coupon_code  text;
alter table public.orders add column if not exists discount     integer not null default 0 check (discount >= 0);
alter table public.orders add column if not exists courier_name text;
alter table public.orders add column if not exists tracking_id  text;
alter table public.orders add column if not exists tracking_url text;

-- ----------------------------------------------------------------- coupons
create table if not exists public.coupons (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,                 -- stored UPPER-CASE
  type        text not null default 'percent' check (type in ('percent','fixed')),
  value       integer not null check (value > 0),   -- percent: 1-100, fixed: BDT
  min_order   integer not null default 0 check (min_order >= 0),
  max_uses    integer check (max_uses is null or max_uses > 0),
  used_count  integer not null default 0 check (used_count >= 0),
  expires_at  timestamptz,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists coupons_code_idx on public.coupons (upper(code));

alter table public.coupons enable row level security;
drop policy if exists "coupons team read"   on public.coupons;
drop policy if exists "coupons admin insert" on public.coupons;
drop policy if exists "coupons admin update" on public.coupons;
drop policy if exists "coupons admin delete" on public.coupons;
-- Staff may VIEW coupons; only admins create/edit/delete. Customers never
-- read the table directly — checkout validates via validate_coupon() RPC.
create policy "coupons team read" on public.coupons
  for select to authenticated using (public.is_staff_or_admin());
create policy "coupons admin insert" on public.coupons
  for insert to authenticated with check (public.is_admin());
create policy "coupons admin update" on public.coupons
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "coupons admin delete" on public.coupons
  for delete to authenticated using (public.is_admin());

-- Discount math in one place (percent of subtotal, or fixed BDT, never
-- more than the subtotal).
create or replace function public.coupon_discount(p_type text, p_value integer, p_subtotal integer)
returns integer language sql immutable as $$
  select greatest(0, least(coalesce(p_subtotal,0),
    case when p_type = 'percent'
         then floor(coalesce(p_subtotal,0) * least(p_value,100) / 100.0)::integer
         else p_value end))
$$;

-- Checkout validation (anon + authenticated). Returns jsonb:
-- {ok:true, code, type, value, discount} or {ok:false, error:"..."}.
create or replace function public.validate_coupon(p_code text, p_subtotal integer)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare c public.coupons%rowtype;
begin
  select * into c from public.coupons
   where upper(code) = upper(trim(coalesce(p_code,''))) limit 1;
  if not found or not c.is_active then
    return jsonb_build_object('ok', false, 'error', 'This coupon code is not valid.');
  end if;
  if c.expires_at is not null and c.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'This coupon has expired.');
  end if;
  if c.max_uses is not null and c.used_count >= c.max_uses then
    return jsonb_build_object('ok', false, 'error', 'This coupon has reached its usage limit.');
  end if;
  if coalesce(p_subtotal,0) < c.min_order then
    return jsonb_build_object('ok', false, 'error',
      'This coupon needs a minimum order of Tk ' || c.min_order || '.');
  end if;
  return jsonb_build_object('ok', true, 'code', upper(c.code), 'type', c.type,
    'value', c.value, 'min_order', c.min_order,
    'discount', public.coupon_discount(c.type, c.value, p_subtotal));
end $$;
revoke all on function public.validate_coupon(text, integer) from public;
grant execute on function public.validate_coupon(text, integer) to anon, authenticated;

-- Server-side enforcement on order insert: recompute discount + total from
-- the coupon row (client numbers are never trusted) and count the use
-- atomically. Invalid/expired/exhausted coupon => order insert fails.
create or replace function public.apply_coupon_on_order()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare c public.coupons%rowtype;
begin
  if new.coupon_code is null or trim(new.coupon_code) = '' then
    new.coupon_code := null;
    new.discount := 0;
    return new;
  end if;
  select * into c from public.coupons
   where upper(code) = upper(trim(new.coupon_code)) for update;
  if not found or not c.is_active then
    raise exception 'Coupon code % is not valid.', new.coupon_code;
  end if;
  if c.expires_at is not null and c.expires_at < now() then
    raise exception 'Coupon % has expired.', upper(c.code);
  end if;
  if c.max_uses is not null and c.used_count >= c.max_uses then
    raise exception 'Coupon % has reached its usage limit.', upper(c.code);
  end if;
  if new.subtotal < c.min_order then
    raise exception 'Coupon % needs a minimum order of Tk %.', upper(c.code), c.min_order;
  end if;
  new.coupon_code := upper(c.code);
  new.discount := public.coupon_discount(c.type, c.value, new.subtotal);
  new.total := greatest(0, new.subtotal - new.discount) + coalesce(new.delivery_charge,0);
  update public.coupons set used_count = used_count + 1 where id = c.id;
  return new;
end $$;

drop trigger if exists orders_apply_coupon on public.orders;
create trigger orders_apply_coupon
  before insert on public.orders
  for each row execute function public.apply_coupon_on_order();

-- ------------------------------------------------------- account cart sync
create table if not exists public.user_carts (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  cart       jsonb not null default '[]'::jsonb,
  wishlist   jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_carts enable row level security;
drop policy if exists "user carts own read"   on public.user_carts;
drop policy if exists "user carts own insert" on public.user_carts;
drop policy if exists "user carts own update" on public.user_carts;
drop policy if exists "user carts own delete" on public.user_carts;
create policy "user carts own read" on public.user_carts
  for select to authenticated using (user_id = auth.uid());
create policy "user carts own insert" on public.user_carts
  for insert to authenticated with check (user_id = auth.uid());
create policy "user carts own update" on public.user_carts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "user carts own delete" on public.user_carts
  for delete to authenticated using (user_id = auth.uid());

-- ------------------------------------------------- guest tracking (extended)
-- Return type changed, so drop first. Now also returns discount/coupon and
-- courier tracking so /track can show them.
drop function if exists public.track_order(text, text);
create function public.track_order(p_order_code text, p_phone text)
returns table (
  order_code      text,
  customer_name   text,
  customer_email  text,
  phone           text,
  address         text,
  area            text,
  items           jsonb,
  subtotal        integer,
  discount        integer,
  coupon_code     text,
  delivery_charge integer,
  total           integer,
  payment_method  text,
  status          text,
  courier_name    text,
  tracking_id     text,
  tracking_url    text,
  created_at      timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select o.order_code, o.customer_name, o.customer_email, o.phone, o.address,
         o.area, o.items, o.subtotal, o.discount, o.coupon_code,
         o.delivery_charge, o.total, o.payment_method, o.status,
         o.courier_name, o.tracking_id, o.tracking_url, o.created_at
  from public.orders o
  where lower(o.order_code) = lower(trim(p_order_code))
    and o.phone = trim(p_phone)
  limit 1
$$;
revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;

-- ============================================================================
-- Referral discount (same as supabase/delta-referral.sql)
-- ============================================================================
-- ============================================================================
-- JR Sportswear — referral discount delta (run once in Supabase SQL Editor;
-- re-run safe). Prerequisite: supabase/schema.sql + delta-2026-12-11.sql
-- (profiles, coupons, validate_coupon, apply_coupon_on_order must exist).
--
-- Rules (keep in sync with `referral` in lib/site.ts):
--   * Friend signs up via /signup?ref=CODE -> referral is PENDING and the
--     friend immediately gets a personal WELCOME coupon (10% off, min
--     order Tk 500, single use, 30 days) to use on their first purchase.
--   * Referrer gets NOTHING at signup. Only when the friend's first order
--     is PLACED does the referrer earn a personal REF coupon (same terms).
--     Admin can cancel a fake order and delete the coupon in /admin/coupons.
--   * Personal coupons (coupons.owner_email set) only work for that email.
-- ============================================================================

-- ------------------------------------------------------------ schema bits
alter table public.profiles add column if not exists referral_code text;
alter table public.profiles add column if not exists referred_by uuid
  references public.profiles (id) on delete set null;
alter table public.profiles add column if not exists referral_status text
  check (referral_status in ('pending', 'earned'));
alter table public.profiles add column if not exists referred_at timestamptz;
alter table public.profiles add column if not exists referral_earned_at timestamptz;
create unique index if not exists profiles_referral_code_idx
  on public.profiles (upper(referral_code)) where referral_code is not null;
create index if not exists profiles_referred_by_idx
  on public.profiles (referred_by) where referred_by is not null;

alter table public.coupons add column if not exists owner_email text;
alter table public.coupons add column if not exists source text;
create index if not exists coupons_owner_email_idx
  on public.coupons (lower(owner_email)) where owner_email is not null;

-- Customers may read ONLY their own personal coupons (account page).
-- Team read policy from the coupon delta still applies on top.
drop policy if exists "coupons own read" on public.coupons;
create policy "coupons own read" on public.coupons
  for select to authenticated
  using (owner_email is not null
         and lower(owner_email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ------------------------------------------------------------- code makers
create or replace function public.gen_referral_code()
returns text language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  loop
    v_code := 'JR' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (
      select 1 from public.profiles where upper(referral_code) = v_code);
  end loop;
  return v_code;
end $$;

create or replace function public.gen_personal_coupon(p_prefix text)
returns text language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  loop
    v_code := p_prefix || '-' ||
      upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (
      select 1 from public.coupons where upper(code) = v_code);
  end loop;
  return v_code;
end $$;

-- Backfill referral codes for existing accounts.
update public.profiles
   set referral_code = public.gen_referral_code()
 where referral_code is null;

-- New signups get a referral code automatically.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, phone, referral_code)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'phone',
    public.gen_referral_code()
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Customers must not edit referral fields themselves. The referral RPC /
-- order trigger set a transaction-local flag to bypass this guard.
create or replace function public.protect_profile_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin()
     and coalesce(current_setting('app.referral_rpc', true), '') <> '1' then
    if new.is_blocked is distinct from old.is_blocked
       or new.blocked_reason is distinct from old.blocked_reason
       or new.email is distinct from old.email
       or new.id is distinct from old.id
       or new.referral_code is distinct from old.referral_code
       or new.referred_by is distinct from old.referred_by
       or new.referral_status is distinct from old.referral_status
       or new.referred_at is distinct from old.referred_at
       or new.referral_earned_at is distinct from old.referral_earned_at then
      raise exception 'Only the admin can change block status, email or referral fields';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------- personal coupon checks
-- validate_coupon gains p_email: personal coupons only validate for owner.
drop function if exists public.validate_coupon(text, integer);
create or replace function public.validate_coupon(
  p_code text, p_subtotal integer, p_email text default null)
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare c public.coupons%rowtype;
begin
  select * into c from public.coupons
   where upper(code) = upper(trim(coalesce(p_code,''))) limit 1;
  if not found or not c.is_active then
    return jsonb_build_object('ok', false, 'error', 'This coupon code is not valid.');
  end if;
  if c.owner_email is not null
     and lower(c.owner_email) <> lower(trim(coalesce(p_email,''))) then
    return jsonb_build_object('ok', false,
      'error', 'This is a personal coupon — it only works for the account it was given to. Log in and use the same email at checkout.');
  end if;
  if c.expires_at is not null and c.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'This coupon has expired.');
  end if;
  if c.max_uses is not null and c.used_count >= c.max_uses then
    return jsonb_build_object('ok', false, 'error', 'This coupon has reached its usage limit.');
  end if;
  if coalesce(p_subtotal,0) < c.min_order then
    return jsonb_build_object('ok', false, 'error',
      'This coupon needs a minimum order of Tk ' || c.min_order || '.');
  end if;
  return jsonb_build_object('ok', true, 'code', upper(c.code), 'type', c.type,
    'value', c.value, 'min_order', c.min_order,
    'discount', public.coupon_discount(c.type, c.value, p_subtotal));
end $$;
revoke all on function public.validate_coupon(text, integer, text) from public;
grant execute on function public.validate_coupon(text, integer, text)
  to anon, authenticated;

-- Order-insert enforcement: same owner check against customer_email.
create or replace function public.apply_coupon_on_order()
returns trigger language plpgsql security definer set search_path = public as $$
declare c public.coupons%rowtype;
begin
  if new.coupon_code is null or trim(new.coupon_code) = '' then
    new.coupon_code := null;
    new.discount := 0;
    return new;
  end if;
  select * into c from public.coupons
   where upper(code) = upper(trim(new.coupon_code)) for update;
  if not found or not c.is_active then
    raise exception 'Coupon code % is not valid.', new.coupon_code;
  end if;
  if c.owner_email is not null
     and lower(c.owner_email) <> lower(trim(coalesce(new.customer_email,''))) then
    raise exception 'This is a personal coupon and cannot be used with this email.';
  end if;
  if c.expires_at is not null and c.expires_at < now() then
    raise exception 'Coupon % has expired.', upper(c.code);
  end if;
  if c.max_uses is not null and c.used_count >= c.max_uses then
    raise exception 'Coupon % has reached its usage limit.', upper(c.code);
  end if;
  if new.subtotal < c.min_order then
    raise exception 'Coupon % needs a minimum order of Tk %.', upper(c.code), c.min_order;
  end if;
  new.coupon_code := upper(c.code);
  new.discount := public.coupon_discount(c.type, c.value, new.subtotal);
  new.total := greatest(0, new.subtotal - new.discount) + coalesce(new.delivery_charge,0);
  update public.coupons set used_count = used_count + 1 where id = c.id;
  return new;
end $$;

-- ---------------------------------------------------------- claim referral
-- Called by the NEW user after email confirm / first login (client keeps
-- ?ref=CODE in localStorage until then). Creates the PENDING referral and
-- the friend's welcome coupon. Referrer reward comes later, on purchase.
create or replace function public.claim_referral(p_ref_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me public.profiles%rowtype;
  referrer public.profiles%rowtype;
  v_coupon text;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Log in first.');
  end if;
  perform set_config('app.referral_rpc', '1', true);

  select * into me from public.profiles where id = auth.uid();
  if not found then
    insert into public.profiles (id, email, referral_code)
    values (auth.uid(), auth.jwt() ->> 'email', public.gen_referral_code())
    returning * into me;
  elsif me.referral_code is null then
    update public.profiles set referral_code = public.gen_referral_code()
     where id = me.id returning * into me;
  end if;

  if me.referred_by is not null then
    select code into v_coupon from public.coupons
     where lower(owner_email) = lower(me.email) and source = 'referral_welcome'
     order by created_at desc limit 1;
    return jsonb_build_object('ok', true, 'already', true, 'coupon', v_coupon);
  end if;

  select * into referrer from public.profiles
   where upper(referral_code) = upper(trim(coalesce(p_ref_code,''))) limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'This referral link is not valid.');
  end if;
  if referrer.id = me.id then
    return jsonb_build_object('ok', false, 'error', 'You cannot refer yourself.');
  end if;
  if me.is_blocked then
    return jsonb_build_object('ok', false, 'error', 'This account is blocked.');
  end if;

  update public.profiles
     set referred_by = referrer.id,
         referral_status = 'pending',
         referred_at = now()
   where id = me.id;

  -- Friend's welcome coupon: 10% / min Tk 500 / single use / 30 days.
  v_coupon := public.gen_personal_coupon('WEL');
  insert into public.coupons
    (code, type, value, min_order, max_uses, expires_at, owner_email, source)
  values
    (v_coupon, 'percent', 10, 500, 1, now() + interval '30 days',
     lower(me.email), 'referral_welcome');

  return jsonb_build_object('ok', true, 'already', false, 'coupon', v_coupon);
end $$;
revoke all on function public.claim_referral(text) from public;
grant execute on function public.claim_referral(text) to authenticated;

-- ------------------------------------------- referrer reward on purchase
-- Fires when the referred friend PLACES their first order (status placed;
-- admin may cancel a fake order and delete the reward coupon). Matches the
-- order by user_id, or by customer_email for a guest checkout with the
-- same email the friend signed up with.
create or replace function public.reward_referrer_on_order()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  friend public.profiles%rowtype;
  referrer public.profiles%rowtype;
  v_coupon text;
begin
  select * into friend from public.profiles
   where referral_status = 'pending'
     and referred_by is not null
     and ((new.user_id is not null and id = new.user_id)
          or (new.user_id is null and new.customer_email is not null
              and lower(email) = lower(trim(new.customer_email))))
   limit 1;
  if not found then
    return new;
  end if;

  select * into referrer from public.profiles where id = friend.referred_by;
  if not found or referrer.email is null then
    return new;
  end if;

  perform set_config('app.referral_rpc', '1', true);
  update public.profiles
     set referral_status = 'earned', referral_earned_at = now()
   where id = friend.id;

  v_coupon := public.gen_personal_coupon('REF');
  insert into public.coupons
    (code, type, value, min_order, max_uses, expires_at, owner_email, source)
  values
    (v_coupon, 'percent', 10, 500, 1, now() + interval '30 days',
     lower(referrer.email), 'referral_reward');
  return new;
end $$;

drop trigger if exists orders_reward_referrer on public.orders;
create trigger orders_reward_referrer
  after insert on public.orders
  for each row execute function public.reward_referrer_on_order();

-- ------------------------------------------------------- my referral info
-- Own code (created if missing) + pending/earned counts and list.
-- No friend emails are exposed — first name + status + date only.
create or replace function public.get_my_referral()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me public.profiles%rowtype;
  v_list jsonb;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Log in first.');
  end if;
  perform set_config('app.referral_rpc', '1', true);
  select * into me from public.profiles where id = auth.uid();
  if not found then
    insert into public.profiles (id, email, referral_code)
    values (auth.uid(), auth.jwt() ->> 'email', public.gen_referral_code())
    returning * into me;
  elsif me.referral_code is null then
    update public.profiles set referral_code = public.gen_referral_code()
     where id = me.id returning * into me;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'name', coalesce(nullif(split_part(coalesce(p.name,''), ' ', 1), ''), 'Friend'),
           'status', p.referral_status,
           'date', p.referred_at,
           'earned_at', p.referral_earned_at)
         order by p.referred_at desc), '[]'::jsonb)
    into v_list
    from public.profiles p
   where p.referred_by = me.id;

  return jsonb_build_object(
    'ok', true,
    'code', me.referral_code,
    'total', (select count(*) from public.profiles where referred_by = me.id),
    'pending', (select count(*) from public.profiles
                 where referred_by = me.id and referral_status = 'pending'),
    'earned', (select count(*) from public.profiles
                where referred_by = me.id and referral_status = 'earned'),
    'referrals', v_list);
end $$;
revoke all on function public.get_my_referral() from public;
grant execute on function public.get_my_referral() to authenticated;
-- JR Sportswear — delta: categories from database (run once; re-run safe)
-- Admin manages categories (name, slug, image, order, active) in
-- Admin > Categories. products.category stores the category NAME (text),
-- unchanged — renaming a category in admin also updates its products.
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  note text not null default '',
  image_url text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists categories_sort_idx on public.categories (sort_order, created_at);

insert into public.categories (name, slug, note, image_url, sort_order) values
  ('Club Jerseys', 'club-jerseys', 'Your favourite club kits', '/images/real-madrid-home.jpg', 0),
  ('National Team', 'national-team', 'Country colours, matchday pride', '/images/bangladesh-home.jpg', 1),
  ('Retro', 'retro', 'Timeless classics for collectors', '/images/ac-milan-retro.jpg', 2),
  ('Shorts', 'shorts', 'Match shorts to complete the kit', '/images/hero.jpg', 3)
on conflict (slug) do nothing;

alter table public.categories enable row level security;
drop policy if exists "categories public read" on public.categories;
drop policy if exists "categories team read" on public.categories;
drop policy if exists "categories admin insert" on public.categories;
drop policy if exists "categories admin update" on public.categories;
drop policy if exists "categories admin delete" on public.categories;
create policy "categories public read" on public.categories
  for select to anon, authenticated using (is_active);
create policy "categories team read" on public.categories
  for select to authenticated using (public.is_staff_or_admin());
create policy "categories admin insert" on public.categories
  for insert to authenticated with check (public.is_admin());
create policy "categories admin update" on public.categories
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "categories admin delete" on public.categories
  for delete to authenticated using (public.is_admin());

-- JR Sportswear — delta: Admin AI Assistant (run once; re-run safe)
-- Product hide/show: products.is_active. Hidden products are invisible
-- to customers (RLS) but still visible to admin/staff.
alter table public.products
  add column if not exists is_active boolean not null default true;

drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products
  for select using (is_active or public.is_staff_or_admin());
