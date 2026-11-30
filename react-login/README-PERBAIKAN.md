# SISMA - hasil perbaikan tahap awal

## Yang diperbaiki
- Import CSS Login disesuaikan dengan nama file `login.css` agar kompatibel dengan hosting Linux.
- `main.jsx` kini memeriksa sesi Supabase: aplikasi utama hanya tampil jika pengguna sudah login, sedangkan halaman Login tampil jika belum login.
- Jika konfigurasi Supabase belum tersedia, aplikasi menampilkan pesan konfigurasi, bukan error karena client bernilai null.
- Ditambahkan `.env.example` sebagai template konfigurasi.

## Menjalankan secara lokal
1. Ekstrak ZIP.
2. Salin `.env.example` menjadi `.env`.
3. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari API settings Supabase. Gunakan anon/publishable key, jangan service-role key.
4. Jalankan `npm install`.
5. Jalankan `npm run dev`.
6. Sebelum hosting, jalankan `npm run build`.

## Status pengerjaan
Paket ini adalah perbaikan fondasi autentikasi dan kompatibilitas import, BUKAN klaim bahwa seluruh modul SISMA sudah selesai atau siap hosting. Modul transaksi, pengelolaan lokasi inventaris, role-based access, kebijakan RLS, serta skema relasi masih perlu diselesaikan dan diuji terhadap database aktual.

Build produksi belum dapat diverifikasi di lingkungan penyusunan karena dependensi Rollup khusus Linux tidak tersedia di `node_modules` yang ikut diunggah dari Windows. Instal ulang dependensi di komputer pengembangan dengan `npm install`, lalu jalankan `npm run build`.

## Keamanan
- File `.env` asli sengaja tidak disertakan dalam ZIP.
- Gunakan Supabase Auth untuk autentikasi; jangan gunakan kolom password pada tabel publik.
- Jangan menonaktifkan RLS atau menaruh service-role key di browser.
