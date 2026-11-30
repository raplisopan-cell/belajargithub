-- SISMA: tabel master kategori
-- Jalankan di Supabase > SQL Editor.
-- Kebijakan ini membatasi akses ke pengguna yang sudah login.

create table if not exists public.kategori (
  id uuid primary key default gen_random_uuid(),
  nama_kategori text not null,
  deskripsi text not null default '',
  created_at timestamptz not null default now(),
  constraint kategori_nama_panjang check (char_length(trim(nama_kategori)) between 1 and 80),
  constraint kategori_nama_unik unique (nama_kategori)
);

create index if not exists kategori_nama_kategori_idx
  on public.kategori (nama_kategori);

alter table public.kategori enable row level security;

drop policy if exists "kategori_select_authenticated" on public.kategori;
drop policy if exists "kategori_insert_authenticated" on public.kategori;
drop policy if exists "kategori_update_authenticated" on public.kategori;
drop policy if exists "kategori_delete_authenticated" on public.kategori;

create policy "kategori_select_authenticated"
  on public.kategori for select to authenticated using (true);
create policy "kategori_insert_authenticated"
  on public.kategori for insert to authenticated with check (true);
create policy "kategori_update_authenticated"
  on public.kategori for update to authenticated using (true) with check (true);
create policy "kategori_delete_authenticated"
  on public.kategori for delete to authenticated using (true);

grant select, insert, update, delete on public.kategori to authenticated;
