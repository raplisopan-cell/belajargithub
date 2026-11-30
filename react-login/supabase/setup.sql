-- SISMA PRO tables. Existing profiles table is preserved.
create table if not exists public.inventaris (
 id uuid primary key default gen_random_uuid(), code text unique not null, name text not null,
 category text, department text not null check(department in ('RPL','TKR','TKJ')),
 location text, qty integer not null default 1 check(qty>=0),
 available integer not null default 1 check(available>=0),
 condition text not null default 'Baik' check(condition in ('Baik','Perlu Perbaikan','Rusak')),
 notes text, created_at timestamptz not null default now()
);
create table if not exists public.peminjaman (
 id uuid primary key default gen_random_uuid(), borrower text not null,
 item_id uuid references public.inventaris(id) on delete set null, item_name text not null,
 department text not null check(department in ('RPL','TKR','TKJ')), qty integer not null default 1 check(qty>0),
 loan_date date not null default current_date, due_date date, return_date date,
 status text not null default 'Dipinjam' check(status in ('Dipinjam','Dikembalikan')),
 created_at timestamptz not null default now()
);
create table if not exists public.aktivitas (
 id uuid primary key default gen_random_uuid(), title text not null, detail text, kind text,
 created_at timestamptz not null default now()
);
alter table public.inventaris enable row level security;
alter table public.peminjaman enable row level security;
alter table public.aktivitas enable row level security;
-- Run once. If policy already exists, remove it first or skip these policy statements.
create policy "sisma admin inventaris" on public.inventaris for all to authenticated
 using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'))
 with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "sisma admin peminjaman" on public.peminjaman for all to authenticated
 using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'))
 with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "sisma admin aktivitas" on public.aktivitas for all to authenticated
 using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'))
 with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
insert into public.inventaris(code,name,category,department,location,qty,available,condition,notes) values
('INV-RPL-001','Laptop Praktikum','Komputer','RPL','Lab RPL',12,12,'Baik','Data awal contoh'),
('INV-TKR-001','Engine Trainer','Alat Praktik','TKR','Lab Otomotif',5,5,'Perlu Perbaikan','Data awal contoh'),
('INV-TKJ-001','Router MikroTik','Jaringan','TKJ','Lab TKJ',10,10,'Baik','Data awal contoh') on conflict(code) do nothing;
