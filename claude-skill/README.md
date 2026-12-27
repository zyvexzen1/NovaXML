# ZYVEX SHINBI ANIMATION STUDIO PRO

Claude plugin/Skill untuk merencanakan produksi animasi supernatural original, cinematic, POV, dan video biasa.

## Download
Setiap push ke branch `main` menjalankan workflow **Build Claude Skill ZIP**. ZIP siap pasang tersedia sebagai artifact pada halaman Actions setelah workflow selesai.

## Struktur
- `.claude-plugin/plugin.json` — manifest plugin.
- `skills/zyvex-animation-director/SKILL.md` — Master Engine dan alur produksi.
- `skills/zyvex-video-analyzer/SKILL.md` — analisis referensi video/link.
- `skills/zyvex-youtube-creator/SKILL.md` — paket publikasi YouTube.
- `references/` — engine matrix, template storyboard, QA, dan panduan.
 
## Catatan kemampuan
Skill ini memberi instruksi kerja, format, checklist, dan template. Skill tidak membawa renderer 3D mandiri atau menjamin akses ke semua tautan video. Analisis hanya boleh menyebut detail yang benar-benar dapat diakses; jika link tidak terbuka, gunakan file upload atau screenshot. Tidak ada klaim upload YouTube otomatis tanpa integrasi yang sesuai.

## Lisensi
Dokumentasi dan template baru di repositori ini: MIT. Lisensi ini tidak mencakup merek, karakter, musik, atau aset pihak ketiga.
