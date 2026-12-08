# WarungCerdas Frontend

Aplikasi web Toko Dede. Saat ini berisi modul **Kasir Cepat**.

## Menjalankan
Butuh Node.js 20.19 atau lebih baru.

```bash
npm install
cp .env.example .env   # VITE_USE_MOCK=true memakai data simulasi
npm run dev
```

## Memakai backend
Di `.env`: `VITE_USE_MOCK=false` dan `VITE_API_BASE_URL=https://.../api/v1`.
Bentuk request dan response: `docs/usulan-kontrak-api.md` (belum disepakati).

## Pengujian
- `npm test`: logika keranjang, ketik cepat, service.
- `npm run test:e2e`: alur di browser. Jalankan `npm run dev` dulu (`BASE_URL`, bawaan http://localhost:5173).
  Uji jalur Axios bersifat opsional: `node tests/e2e/stub-server.mjs`, jalankan app kedua dengan
  `VITE_USE_MOCK=false VITE_API_BASE_URL=http://localhost:4100/api/v1`, lalu set `API_URL` ke alamatnya.
  Pertama kali: `npx playwright install chromium`.

Skenario gagal (mode mock): tambahkan `?mock=fail`, `timeout`, `offline`, `loadfail`, atau `empty` pada alamat.

## Struktur
- `src/features/kasir/`: halaman, komponen, hook, logika
- `src/services/`: Axios dan data tiruan dengan bentuk yang sama
- `src/components/ui/`, `src/app/`: dipakai bersama
