# NovaXML

Dashboard analisis Mobile Legends dengan tema gelap biru-sian.

## Status saat ini
- UI responsif: Overview, Hero Database, S43 Meta Center, Combo Meta, Account Analysis, dan Player Lookup.
- Backend Express dengan health check dan proxy GET generik.
- Data contoh/placeholder **bukan data live resmi**. Integrasi endpoint dan format API key belum diverifikasi, sehingga fitur live belum aktif otomatis.
- Tidak meminta password, OTP, cookie, atau kode verifikasi akun MLBB.

## Jalankan lokal
1. Gunakan Node.js 18 atau lebih baru.
2. Salin `.env.example` menjadi `.env` bila ingin mengatur environment.
3. Jalankan `npm install`.
4. Jalankan `npm start`.
5. Buka `http://localhost:3000`.

## Deploy
Deploy sebagai aplikasi Node.js pada layanan hosting yang mendukung Node 18+. Atur `MLBB_API_BASE` dan `MLBB_API_KEY` di Environment Variables pada dashboard hosting. Jangan commit file `.env` atau menaruh key di frontend.

## API pihak ketiga
Periksa dokumentasi penyedia, batas penggunaan, format autentikasi, dan lisensinya sebelum mengaktifkan integrasi. Jangan menganggap semua penyedia memakai header `x-api-key`.

## Catatan
NovaXML adalah proyek komunitas tidak resmi dan tidak berafiliasi dengan Moonton.
