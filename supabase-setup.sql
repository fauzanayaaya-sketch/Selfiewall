-- ============================================================
-- SETUP SUPABASE UNTUK WEBSITE SELFIE WALL ONLINE
-- ============================================================
-- Cara pakai:
-- 1. Buka Supabase Dashboard
-- 2. Masuk ke SQL Editor
-- 3. Paste semua kode ini
-- 4. Klik Run
-- 5. Buat bucket Storage bernama: selfies
-- 6. Set bucket selfies menjadi Public
--
-- Catatan:
-- Policy di bawah dibuat untuk demo/project kuliah.
-- Untuk website publik serius, lebih aman tambahkan login admin,
-- moderasi foto, rate limit, dan validasi file di server.

create table if not exists public.selfie_visitors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  message text not null,
  image_url text not null,
  image_path text not null,
  status text not null default 'approved',
  created_at timestamptz not null default now()
);

alter table public.selfie_visitors enable row level security;

drop policy if exists "public_read_approved_selfie_visitors" on public.selfie_visitors;
create policy "public_read_approved_selfie_visitors"
on public.selfie_visitors
for select
to anon
using (status = 'approved');

drop policy if exists "public_insert_selfie_visitors" on public.selfie_visitors;
create policy "public_insert_selfie_visitors"
on public.selfie_visitors
for insert
to anon
with check (
  status = 'approved'
  and length(name) <= 30
  and length(message) <= 90
);

-- Jalankan policy storage ini setelah bucket "selfies" dibuat.
-- Kalau error karena bucket belum ada, buat bucket dulu di menu Storage.

drop policy if exists "public_read_selfies_bucket" on storage.objects;
create policy "public_read_selfies_bucket"
on storage.objects
for select
to anon
using (bucket_id = 'selfies');

drop policy if exists "public_upload_selfies_bucket" on storage.objects;
create policy "public_upload_selfies_bucket"
on storage.objects
for insert
to anon
with check (
  bucket_id = 'selfies'
  and lower((storage.foldername(name))[1]) = 'public'
);
