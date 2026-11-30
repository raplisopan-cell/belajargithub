SISMA — MODUL KATEGORI

File dalam paket:
- App.jsx: versi App.jsx milikmu dengan import CategoryPage dan routing Kategori sudah ditambahkan.
- CategoryPage.jsx: halaman CRUD kategori yang terhubung ke Supabase.
- CategoryPage.css: styling halaman kategori.
- kategori.sql: SQL untuk membuat tabel dan RLS.

Pemasangan:
1. Backup App.jsx lama.
2. Ganti src/App.jsx dengan App.jsx dari paket ini.
3. Simpan CategoryPage.jsx dan CategoryPage.css di folder src/ (selevel dengan App.jsx).
4. Jalankan isi kategori.sql di Supabase SQL Editor.
5. Pastikan tabel barang masih memiliki kolom kategori bertipe text (sesuai App.jsx yang kamu kirim).
6. Jalankan npm run dev dan buka menu Kategori.

Catatan keamanan: policy SQL ini mengizinkan semua akun yang sudah login membaca dan mengelola kategori. Sebelum aplikasi dipakai banyak role, batasi kebijakan insert/update/delete untuk role Admin/Petugas sesuai struktur profil/role di Supabase. Tidak ada tabel lama yang dihapus atau diubah.
