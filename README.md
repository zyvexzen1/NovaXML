# NovaXML

Dashboard analisis Mobile Legends dengan tema gelap biru-sian.

## Fitur yang sudah dibuat
- Dashboard statistik win rate, pick rate, dan ban rate berdasarkan filter rank dan periode.
- Hero Database dari endpoint publik, pencarian nama/role, dan detail skill serta relasi hero.
- Season 43 Patch 2.2.38: daftar 27 buff, 7 nerf, dan 6 adjustment.
- Combo Meta berisi contoh komposisi, kelebihan, kekurangan, dan counterplay umum.
- Analisis koleksi manual yang berjalan lokal di browser.
- Backend Express, cache dua menit, fallback host API, dan pembatasan endpoint proxy.

## Sumber data dan API key
NovaXML memakai **Rone Arena API** (`arena.rone.dev`) untuk data hero dan statistik publik. Dokumentasi penyedia menyatakan endpoint publik tidak membutuhkan API key dari pengguna. Tidak ada API key resmi Moonton yang perlu ditempelkan ke frontend. API provider bisa sewaktu-waktu tidak tersedia atau mengembalikan error; dashboard akan menampilkan pesan error, bukan mengarang data.

User endpoints seperti profil, statistik pribadi, dan match history membutuhkan autentikasi dengan kode verifikasi dalam game dan JWT. Fitur tersebut sengaja tidak diaktifkan; NovaXML tidak meminta atau menyimpan kode verifikasi, password, atau token akun.

Kredit data: **Data from Rone Arena API. Game data © Moonton.** Proyek ini tidak resmi dan tidak berafiliasi dengan Moonton. Patuhi ketentuan penggunaan API penyedia.

## Jalankan lokal
1. Gunakan Node.js 18 atau lebih baru.
2. Jalankan `npm install`.
3. Salin `.env.example` menjadi `.env` jika ingin mengganti URL API.
4. Jalankan `npm start`.
5. Buka `http://localhost:3000`.

## Deploy
Repository sudah menyertakan `render.yaml` untuk membuat Web Service Node.js di Render. Di Render, pilih **New → Blueprint**, hubungkan repository ini, lalu ikuti konfigurasi dari `render.yaml`. Build command `npm install`, start command `npm start`, dan health check `/api/health`. Setelah deploy selesai, Render akan memberi URL website. Port dibaca dari environment `PORT`.

## Catatan status
Source code sudah tersedia di GitHub. Koneksi data dilakukan melalui backend saat aplikasi dijalankan. Keberhasilan respons live bergantung pada ketersediaan host Rone Arena dan belum bisa dinyatakan teruji dari repository saja. Website juga perlu di-deploy ke hosting sebelum punya URL publik aktif.
