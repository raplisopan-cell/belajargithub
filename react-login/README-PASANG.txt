SISMA — PAKET PROJECT TERPADU

Paket ini menyatukan file aplikasi yang tersedia: App, dashboard premium, CSS, kategori, lokasi, login Supabase, peminjaman, pengembalian, entry point Vite, dan template koneksi Supabase.

CARA MENJALANKAN
1. Ekstrak ZIP. Buka folder SISMA-PAKET-LENGKAP di VS Code.
2. Jalankan npm install.
3. Salin .env.example menjadi .env. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY dari Project Settings > API di Supabase. Jangan bagikan key rahasia/service_role.
4. Pastikan tabel, kolom, Storage bucket, dan RPC yang dipakai modul sudah dibuat di Supabase. File kategori.sql disertakan sebagai referensi modul kategori.
5. Jalankan npm run dev. Sebelum hosting, jalankan npm run build.

CATATAN PENTING
- ZIP ini menggabungkan file yang tersedia dari percakapan/library; bukan salinan penuh folder lokal kamu.
- File .env asli, kredensial Supabase, dan data database tidak disertakan. Isi sendiri dengan kredensial proyek milikmu.
- Modul Laporan Kerusakan dan Pengguna di App.jsx masih berupa halaman placeholder/Coming Soon pada sumber yang tersedia.
- Belum bisa menjamin build/hosting berhasil sebelum diuji pada project Supabase kamu karena kebijakan RLS, struktur tabel, Storage, dan RPC harus cocok.
- Simpan backup project lama sebelum menimpa file.
