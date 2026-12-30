# mfzanID Web

Halaman web resmi untuk arsip cerita pendek animasi 3D **mfzanID** karya **Diky Muhamad Fauzan**, membahas cerita fiksi seputar pertanian, peternakan, perikanan, dan perkebunan yang diangkat dari cara kerja di dunia nyata.

## Menjalankan di komputer lokal

Pastikan Node.js versi 20 atau 22 sudah terpasang, lalu jalankan perintah berikut di folder proyek:

```bash
npm install
npm run dev
```

Buka `http://localhost:5173` di peramban. Untuk menguji hasil akhir sebelum rilis:

```bash
npm run build
npm run preview
```

## Sinkronisasi otomatis YouTube (`@mfzanID`)

Daftar episode, jumlah tayangan seri, dan jumlah subscriber dibaca dari `public/data/youtube.json` dengan cadangan data di `src/data/site.ts`.

Supaya GitHub Actions memperbarui data otomatis setiap 3 jam saat ada video baru di channel `@mfzanID`:

1. Buat API key untuk **YouTube Data API v3** di Google Cloud Console.
2. Buka repositori ini di GitHub, lalu masuk ke **Settings > Secrets and variables > Actions**.
3. Tambahkan Repository Secret baru bernama `YOUTUBE_API_KEY` dan tempelkan API key tersebut.
4. Di pengaturan **Settings > Pages**, pilih sumber **GitHub Actions** agar setiap pembaruan di branch `main` otomatis terbit.

Kamu juga bisa menjalankan sinkronisasi secara manual di terminal lokal:

```bash
YOUTUBE_API_KEY="api_key_kamu" npm run sync:yt
```

Jika `YOUTUBE_API_KEY` belum diisi, skrip `scripts/sync-youtube.mjs` akan keluar dengan aman tanpa merusak berkas `public/data/youtube.json` yang sudah ada. Dua video percobaan lama (`18Ddhgt3TNI` dan `hte6JoyX55o`) otomatis disaring dan tidak ditampilkan di halaman.

## Lokasi aset dan data

- `public/data/youtube.json`: data statistik channel dan daftar episode hasil sinkronisasi.
- `src/data/site.ts`: tipe data TypeScript, akun resmi, daftar tanya jawab (FAQ), dan data cadangan.
- `public/media/ep001.jpg` dan `public/media/ep002.jpg`: sampul lokal untuk dua episode awal. Episode baru (`EP 03` dan seterusnya) otomatis memakai sampul resolusi tertinggi dari YouTube.
- `public/media/diky-cutout.png`: foto potongan transparan Diky Muhamad Fauzan untuk potret kode ASCII interaktif di bagian kreator.
- `scripts/sync-youtube.mjs`: skrip pengambil data YouTube Data API v3.
- `.github/workflows/sync-youtube.yml` dan `.github/workflows/deploy.yml`: jadwal sinkronisasi berkala dan penerbitan ke GitHub Pages.

## Menambah video MP4 lokal (opsional, biar 1 tap langsung jalan)

Kalau nanti mau mengganti embed YouTube jadi video `.mp4` langsung (1 tap langsung putar ada suara tanpa tampilan YouTube):

1. Simpan file video (disarankan dikompres dulu biar ringan) ke `public/media/`, misalnya `public/media/ep001.mp4`.
2. Buka `public/data/youtube.json`, lalu tambahkan `"localVideo": "./media/ep001.mp4"` di episode yang diinginkan.
3. Commit dan push ke branch `main`. Field `localVideo` otomatis dijaga oleh `scripts/sync-youtube.mjs` jadi tidak akan tertimpa saat sinkronisasi YouTube jalan.