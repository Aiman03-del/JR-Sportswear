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
