# NovaXML

Dashboard komunitas Mobile Legends dengan backend Node.js, UI responsif, statistik hero publik, dan patch notes dinamis.

## Fitur
- Statistik win rate, pick rate, dan ban rate dengan filter rank dan periode.
- Katalog hero publik dengan pencarian nama/role dan detail hero.
- Patch Center membaca daftar versi dan perubahan hero dari endpoint patch notes.
- Combo Meta editorial dengan kelebihan dan kekurangan yang diberi label sebagai panduan umum.
- Collection Analysis lokal di browser.
- Pemeriksaan backend dan pemeriksaan koneksi provider secara terpisah.
- Cache API 2 menit dan fallback host provider.

## API dan keamanan
Menggunakan Rone Arena API, layanan komunitas tidak resmi. Endpoint data publik tidak memerlukan API key pengguna. NovaXML tidak meminta password, OTP, kode verifikasi, atau token akun. Player Lookup pribadi sengaja tidak diaktifkan.

Kredit: Data from Rone Arena API. Game data © Moonton. NovaXML tidak berafiliasi dengan Moonton. Patuhi ketentuan penggunaan API penyedia, termasuk batas request dan aturan penggunaan komersial.

## Jalankan lokal
1. Gunakan Node.js 18 atau lebih baru.
2. Jalankan `npm install`.
3. Opsional: salin `.env.example` ke `.env` untuk mengganti `MLBB_API_BASE`.
4. Jalankan `npm start`.
5. Buka `http://localhost:3000`.

## Deploy ke Render
1. Buka Render dan pilih **New → Blueprint**.
2. Hubungkan repository `zyvexzen1/NovaXML`.
3. Render membaca `render.yaml`, lalu deploy service.
4. Setelah deploy, buka URL yang diberikan Render.
5. Periksa `/api/health` untuk status backend dan `/api/health/upstream` untuk tes provider.

## Status
Source code dan konfigurasi deploy tersedia di repository. Website baru online setelah pemilik repository menghubungkannya ke hosting. Respons API live bergantung pada ketersediaan Rone Arena dan harus diverifikasi setelah deploy.
