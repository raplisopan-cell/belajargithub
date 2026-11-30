SISMA — PAKET WEBSITE (SUMBER PROYEK)

Paket ini dibuat dari ZIP proyek yang kamu unggah, dengan file rahasia dan folder berat dikecualikan:
- .env tidak disertakan
- node_modules tidak disertakan
- dist (hasil build lama) tidak disertakan

CARA MENJALANKAN
1. Ekstrak ZIP.
2. Buka folder proyek di VS Code.
3. Jalankan: npm install
4. Salin .env.example menjadi .env.
5. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY dari pengaturan API proyek Supabase milikmu.
6. Jalankan: npm run dev
7. Untuk membuat hasil produksi: npm run build

KEAMANAN
Jangan pernah membagikan .env atau Supabase service_role key. Gunakan anon/publishable key di frontend dan atur Row Level Security (RLS) pada Supabase.

KONDISI FITUR BERDASARKAN KODE YANG DIUNGGAH
- Tersedia: Login, Dashboard, Data Barang, Kategori, Lokasi, Peminjaman, Pengembalian, Pengaturan.
- Laporan Kerusakan dan Pengguna masih diarahkan ke halaman placeholder "Dalam pengembangan" pada App.jsx.
- Search inventaris tersedia di halaman Data Barang; pencarian global dari header belum tersedia.
- Peminjaman/Pengembalian memakai tabel dan RPC Supabase; pastikan skema tabel, relasi, fungsi RPC, serta kebijakan RLS di proyek Supabase cocok.
- Build belum dapat diverifikasi di lingkungan ini karena dependency Rollup platform Linux tidak tersedia dalam node_modules yang ikut diunggah. Jalankan npm install di komputer kamu, lalu npm run build untuk verifikasi.

Catatan: Ini paket sumber proyek yang dirapikan, bukan klaim bahwa seluruh modul dan database sudah selesai/teruji.
