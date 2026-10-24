# Catatan Tailwind + CSS Lama

Project ini memakai Tailwind CSS melalui CDN di halaman HTML dalam folder `public/`. Konfigurasi `preflight: false` menjaga reset bawaan Tailwind agar tidak menimpa tampilan yang sudah dibuat dengan CSS lama.

- CSS lama tetap digunakan melalui file seperti `landing.css`, `login.css`, `community.css`, dan `settings.css`.
- Utility Tailwind bisa ditambahkan langsung di atribut `class` HTML, contohnya `inline-flex items-center justify-center gap-2`.
- CSS khusus tetap ditulis di file CSS seperti biasa.
- File `.env`, folder `.git`, dan `node_modules` tidak disertakan dalam ZIP demi keamanan dan ukuran file. Buat kembali `.env` lokal menggunakan variabel yang tercantum di README.

Jalankan dengan `npm install`, lalu `npm start`.
