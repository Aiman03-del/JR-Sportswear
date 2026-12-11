-- ============================================================================
-- JR Sportswear — delta 2026-12-11 (run once in Supabase SQL Editor; re-run safe)
-- Adds: coupons + server-side discount trigger, courier tracking fields,
-- account cart/wishlist sync (user_carts), extended track_order RPC.
-- Prerequisite: supabase/schema.sql has already been run (is_admin() /
-- is_staff_or_admin() must exist).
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
