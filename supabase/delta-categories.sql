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
