-- JR Sportswear — delta: Admin AI Assistant (run once; re-run safe)
-- Product hide/show: products.is_active. Hidden products are invisible
-- to customers (RLS) but still visible to admin/staff.
alter table public.products
  add column if not exists is_active boolean not null default true;

drop policy if exists "products public read" on public.products;
create policy "products public read" on public.products
  for select using (is_active or public.is_staff_or_admin());
