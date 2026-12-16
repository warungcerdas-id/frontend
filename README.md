# WarungCerdas Frontend

Aplikasi web Toko Dede. Berisi Kasir, Produk, Stok (masuk, cek fisik, scan foto), Rekap & riwayat, Dasbor insight, Asisten (Catat cepat, Tanya), Pengaturan, Panduan.

## Menjalankan
Butuh Node.js 20.19 atau lebih baru.

```bash
npm install
cp .env.example .env   # VITE_USE_MOCK=true memakai data simulasi
npm run dev
```

## Memakai backend
Di `.env`: `VITE_USE_MOCK=false` dan `VITE_API_BASE_URL=https://.../api/v1`.
Scan foto memanggil Space AI: isi `VITE_AI_BASE_URL` (lihat `.env.example`).
Kontrak: `docs/api-contract.md` di repo backend. Pemetaan dan pertanyaan terbuka: `docs/catatan-integrasi-backend.md`.
Saat memakai backend, aplikasi meminta login (`POST /auth/login`); server Render yang tertidur dibangunkan lewat `/health` (sampai 30 detik).

## Pengujian
- `npm test`: logika keranjang, ketik cepat, service.
- `npm run test:e2e`: alur di browser. Jalankan `npm run dev` dulu (`BASE_URL`, bawaan http://localhost:5173).
  Uji jalur Axios bersifat opsional, memakai server tiruan sesuai kontrak (`node tests/e2e/stub-server.mjs`, login pakdede / password123).
  Jalankan app kedua dengan `VITE_USE_MOCK=false VITE_API_BASE_URL=http://localhost:4100/api/v1`, lalu set `API_URL` ke alamatnya.
  Pertama kali: `npx playwright install chromium`.

Skenario gagal (mode mock): tambahkan `?mock=fail`, `timeout`, `offline`, `loadfail`, `empty`, `aifail`, `scanfail`, atau `scanempty` sebelum `#`, misalnya `/?mock=scanfail#/stok/masuk`.

Alamat memakai hash (`#/produk`, `#/stok`, `#/rekap`, `#/dasbor`, `#/ai`, `#/pengaturan`, `#/panduan`) tanpa React Router.
`npm run test:e2e` menjalankan `kasir.e2e.mjs` dan `fitur.e2e.mjs`.

## Struktur
- `src/features/`: kasir, produk, stok, scan, rekap, dasbor, asisten
- `src/services/`: Axios dan data tiruan dengan bentuk yang sama
- `src/components/ui/`, `src/app/`: dipakai bersama
