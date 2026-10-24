# Panduan mengaktifkan Login Google RAPLIART

Tombol **Lanjutkan dengan Google** sudah tersedia di `public/login.html` dan handler OAuth ada di `public/login.js`. Supaya semua pengunjung bisa masuk memakai akun Google mereka, provider Google tetap harus diaktifkan di dashboard Supabase milik pemilik project. Ini tidak bisa diaktifkan hanya dari kode website.

## 1. Aktifkan Google di Supabase
1. Buka dashboard Supabase dan pilih project RAPLIART.
2. Masuk ke **Authentication → Providers** (pada beberapa tampilan bernama **Sign In / Providers**).
3. Pilih **Google**, lalu aktifkan providernya.
4. Buat OAuth Client ID dan Client Secret di Google Cloud Console untuk aplikasi web, lalu masukkan keduanya ke konfigurasi Google provider di Supabase. Jangan masukkan Client Secret ke file frontend.
5. Di Google Cloud Console, tambahkan redirect URI resmi yang ditampilkan Supabase pada halaman provider. Untuk project ini, formatnya adalah `https://xlwimhrbspbsbogcbnaf.supabase.co/auth/v1/callback`. Pastikan nilainya sama persis dengan yang ditampilkan dashboard Supabase.
6. Simpan konfigurasi provider.

## 2. Atur URL redirect website
Di Supabase, buka **Authentication → URL Configuration**. Tambahkan URL login website ke **Redirect URLs**, misalnya:
- `http://localhost:3000/login.html` untuk pengembangan lokal.
- `https://DOMAIN-WEBSITE-LO` ganti dengan domain website yang benar, lalu tambahkan `/login.html` di akhir.

Atur **Site URL** ke domain utama website yang sudah dipublikasikan. Jangan biarkan teks contoh `DOMAIN-WEBSITE-LO`; ganti dengan domain asli.

## 3. Izinkan pembuatan akun baru
Jika pengunjung yang baru pertama kali memakai Google juga harus bisa membuat akun, pastikan pendaftaran pengguna baru (signups) di pengaturan Auth tidak dinonaktifkan. Login Google pertama biasanya membuat akun Auth baru secara otomatis.

## 4. Jalankan dan tes
1. Ekstrak ZIP ini ke folder baru.
2. Salin `.env` dari project lama secara lokal jika backend membutuhkannya; file rahasia sengaja tidak disertakan di ZIP.
3. Jalankan `npm install`, lalu `npm start`.
4. Buka `http://localhost:3000/login.html`, klik **Lanjutkan dengan Google**, lalu pilih akun Google.

## Catatan keamanan
- Jangan unggah `.env`, Google Client Secret, atau Supabase `service_role` key ke GitHub/frontend.
- Supabase publishable/anon key boleh dipakai di frontend dengan Row Level Security (RLS) yang benar.
- Jika muncul `redirect_uri_mismatch`, samakan redirect URI di Google Cloud dengan URI callback yang ditampilkan Supabase. Jika muncul `redirect not allowed`, tambahkan URL website ke Redirect URLs Supabase.
