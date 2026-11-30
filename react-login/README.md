# SISMA PRO
Sistem Informasi Manajemen Inventaris Sekolah berbasis React + Vite + Supabase.

## Menjalankan
1. Extract ZIP dan buka folder `SISMA-PRO` di VS Code.
2. Jalankan terminal di folder tersebut: `npm install`
3. Copy `.env.example` menjadi `.env` dan isi URL Supabase serta anon/public key.
4. Buka Supabase → SQL Editor, jalankan isi `supabase/setup.sql`.
5. Pastikan akun admin Auth ada dan `profiles.role` bernilai `admin`.
6. Jalankan `npm run dev`, buka URL yang ditampilkan Vite.

Jangan gunakan service_role key pada frontend.

## Mode demo
Jika konfigurasi Supabase belum diisi, aplikasi tetap dapat dibuka dalam mode demo lokal. Data demo tidak tersimpan permanen.
