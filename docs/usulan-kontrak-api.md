# Usulan kontrak API untuk Kasir Cepat

Untuk dibahas dengan Yasyfi. **Belum disepakati, belum ada endpoint yang tersedia.**
Semua di bawah `/api/v1`, header `Authorization: Bearer <token>`.

## GET /products → 200, array
```json
[{"id":"p1","name":"Telur","category":"Sembako","unit":"kg","price":29000,"stock":12,
  "isWeighed":true,"isFavorite":true,"lowStockThreshold":5,"expiredQty":0,"nearExpiry":false}]
```

## GET /transactions/summary?date=YYYY-MM-DD → 200
```json
{"count":16,"total":413000}
```

## POST /transactions → 201
Header `Idempotency-Key: <string>`.
```json
{"items":[{"productId":"p1","qty":0.5,"unitPrice":29000}],"allowStockCorrection":false}
```
```json
{"id":"t1","number":"TRX-0001","createdAt":"2026-12-08T10:42:00+07:00",
 "items":[{"productId":"p1","name":"Telur","qty":0.5,"unitPrice":29000,"subtotal":14500}],
 "total":14500,"corrections":[]}
```
`corrections`: `[{"productId":"x","name":"Terigu","unit":"kg","qty":1}]`.

## Error: `{"code": "...", "details": ..., "transaction": ...}`
| HTTP | code | Kapan |
|---|---|---|
| 401 | - | Belum login |
| 409 | INSUFFICIENT_STOCK | Stok kurang dan `allowStockCorrection=false`; `details` = bentuk `corrections` |
| 409 | PRICE_CHANGED | `unitPrice` beda dengan harga sekarang |
| 409 | ALREADY_SAVED | Kunci sudah dipakai untuk `items` lain; sertakan `transaction` lama |
| 422 | - | Data tidak valid |

## Aturan yang dibutuhkan frontend
1. Total dihitung di server.
2. Cek dan kurangi stok dalam satu transaksi database dengan penguncian baris.
3. Kunci sama dan `items` sama: kembalikan transaksi lama, jangan buat baru.
4. Kunci hanya disimpan bila transaksi berhasil.
5. Koreksi stok dicatat sebagai mutasi tersendiri.
6. CORS mengizinkan header `Authorization` dan `Idempotency-Key`.

## Masih terbuka
- Batch EXP mana yang dikurangi saat penjualan? Bolehkah barang kedaluwarsa terjual?
- Di mana frontend menyimpan token? Sementara dibaca dari `localStorage.wc_token`.
