TEMPLATE WEBSITE SELFIE WALL ONLINE - SUPABASE
==============================================

Fitur:
- Popup awal saat website dibuka
- Kamera selfie pengunjung
- Upload foto ke Supabase Storage
- Simpan nama, pesan, link foto, dan waktu upload ke Supabase Database
- Galeri online tampil untuk semua pengunjung

STRUKTUR FILE
=============
website-selfie-supabase-online/
│
├── index.html
├── supabase-setup.sql
├── css/
│   └── style.css
├── js/
│   ├── supabase-config.js
│   └── main.js
└── README.txt

LANGKAH SETUP SUPABASE
======================

1. Buat project di Supabase
   - Buka https://supabase.com
   - Buat project baru

2. Buat bucket Storage
   - Masuk ke menu Storage
   - Buat bucket baru bernama:
     selfies
   - Set bucket menjadi Public

3. Buat table dan policy
   - Masuk ke SQL Editor
   - Buka file supabase-setup.sql
   - Copy semua isinya
   - Paste ke SQL Editor
   - Klik Run

4. Ambil Project URL dan anon public key
   - Masuk ke Project Settings > API
   - Copy Project URL
   - Copy anon public key

5. Isi file konfigurasi
   - Buka js/supabase-config.js
   - Ganti:

     const SUPABASE_URL = "ISI_PROJECT_URL_SUPABASE_KAMU";
     const SUPABASE_ANON_KEY = "ISI_ANON_PUBLIC_KEY_SUPABASE_KAMU";

   - Jangan pernah menaruh service_role key di frontend.

6. Jalankan website
   - Buka folder di VS Code
   - Klik kanan index.html
   - Open with Live Server
   - Coba selfie dan kirim

7. Upload ke hosting
   - Bisa pakai GitHub Pages, Netlify, atau Vercel
   - Untuk kamera, hosting harus HTTPS

CATATAN KEAMANAN
================
Versi ini dibuat untuk demo/project.
Untuk website publik serius, disarankan:
- Foto masuk status pending dulu
- Admin approve foto sebelum tampil
- Tambahkan proteksi spam
- Batasi ukuran file
- Buat halaman admin untuk hapus/approve foto


UPDATE GALERI ATAS + FLOATING
=============================

Perubahan pada versi ini:
1. Section Galeri Pengunjung dipindahkan ke atas, sebelum bagian Ambil Selfie.
2. Ditambahkan widget galeri melayang di kanan bawah website.
3. Widget melayang menampilkan maksimal 3 foto terbaru dari Supabase.
4. Tombol "Lihat Galeri" pada hero diarahkan ke galeri terlebih dahulu.
5. Widget bisa ditutup dengan tombol X.

File yang berubah:
- index.html
- css/style.css
- js/main.js


UPDATE TOMBOL HAPUS
===================
Tombol "Hapus Galeri Demo" telah dihapus dari tampilan publik.
Penghapusan foto online sebaiknya dilakukan melalui Supabase Dashboard
atau halaman admin khusus.
