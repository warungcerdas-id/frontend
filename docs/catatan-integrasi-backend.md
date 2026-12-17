# Catatan integrasi dengan backend

Acuan: `docs/api-contract.md` di repo backend (v1.0). Adaptasi ada di `src/services/`; komponen tidak tahu bentuk backend.

## Pemetaan
| Kontrak backend | Dipakai frontend |
|---|---|
| `{success, message, data}` | `services/*Service.js` membuka `data.data` |
| `sell_price`, `is_favorite`, `min_stock` | `price`, `isFavorite`, `lowStockThreshold` |
| `nearest_exp_status`: `near_exp`, `expired` | `nearExpiry`, `isExpired` (tag "Hampir kedaluwarsa", "Kedaluwarsa") |
| `unit === 'kg'` | `isWeighed` (tombol berat). Satuan lain dihitung bulat. Keputusan frontend |
| `POST /transactions` body `idempotency_key`, `allow_negative_stock`, `items[{product_id, quantity}]` | `create({items, allowStockCorrection}, key)` |
| `409 INSUFFICIENT_STOCK` | Sheet "Stok kurang"; lanjut = kirim ulang dengan `allow_negative_stock: true` |
| `GET /recap/summary?date_from&date_to` (hari ini) | Ringkasan di header Kasir |
| `GET /health` (30 dtk), request lain 15 dtk | Dipanggil sekali saat aplikasi dibuka |
| 502/503/504 atau `SERVER_TIMEOUT` | Pesan "Server sedang dalam proses pemanasan (cold start)..." |
| `401` | Kembali ke halaman login; keranjang tetap |

## Untuk dibahas dengan Yasyfi
1. **Kunci sama, isi barang beda:** backend membalas 200 dengan transaksi lama. Frontend sudah membandingkan isinya dan memberi tahu pengguna, tetapi sebaiknya backend menolak (misalnya 409 `IDEMPOTENCY_CONFLICT`).
2. **Stok minus saat koreksi:** `stock` menjadi negatif (4 dikurangi 5 menjadi −1) dan mutasi `CORRECTION` mencatat seluruh jumlah (−5), bukan selisih 1. Apakah ini yang dimaksud? Mockup menyebut "selisih dicatat sebagai koreksi".
3. **Kedaluwarsa tanpa jumlah:** `GET /products` hanya memberi status terdekat, bukan jumlah barang kedaluwarsa seperti mockup ("2 kedaluwarsa"). Frontend menampilkan "Kedaluwarsa" saja.
4. **Presisi:** `quantity` disimpan 2 desimal; frontend dibatasi 2 desimal.
5. **Timeout 14 detik:** server mengirim 504 tetapi transaksi bisa tetap selesai. Karena itu retry dengan kunci yang sama wajib (sudah diterapkan).
6. **Login:** kontrak memakai `username`, mockup menulis "Nomor HP atau email". Halaman login di sini sementara; serahkan ke pemilik halaman login bila ada.

## Layar baru: kebutuhan dan celah (untuk Yasyfi)
Endpoint yang dipakai: products (list/get/create/patch/delete/suggest-meta), batches (list/create/dispose), transactions (create/list/get), recap (summary/mutations/export).

**Belum ada di server (frontend menampilkan "Fitur ini belum tersedia di server. Tidak ada data yang berubah."):**
1. **Penyesuaian stok dari hitungan fisik.** Usulan: `POST /stock/adjustments {product_id, counted_qty, reason, notes}` yang mencatat mutasi `CORRECTION`.
2. **Ubah tanggal EXP batch yang sudah ada.** Usulan: `PATCH /batches/:id {expired_date}`.
3. **Pemasok di batch.** Mockup menulis "Sales atau toko"; field belum ada, jadi tidak ditampilkan.
4. **Pengaturan** (hari "hampir kedaluwarsa", batas stok menipis) disimpan di browser saja.
5. **Idempotensi** `POST /products` dan `POST /batches` tidak ada. Frontend memeriksa hasil (cek daftar/stok) sebelum mengirim ulang setelah timeout.

**Scan foto:** frontend memanggil Space AI langsung (`VITE_AI_BASE_URL`, instance Axios terpisah, JWT tidak ikut terkirim), sesuai kontrak tim DS. Ini berbeda dari aturan awal "frontend tidak memanggil AI langsung"; mohon dikonfirmasi. Hasil dicocokkan ke katalog lewat tautan SKU yang dipilih pemilik di tab AI (disimpan di perangkat, karena produk di backend belum punya field SKU), lalu lewat nama. Bila belum terhubung atau nama ambigu, pengguna menghubungkannya sendiri. Space tidur setelah 48 jam, jadi foto pertama bisa 20-30 detik (frontend mencoba ulang 3 kali).

**Tab AI:** sejak 17 Des 2026 tab tengah adalah "Hitung dari foto" (deteksi SKU dari foto, beta). Halaman Asisten lama ("Catat cepat" dan "Tanya", berbasis aturan teks, bukan AI) dihapus karena tim AI tidak membuat model teks. Kasir tetap punya input cepat (`telur 2 kg, kopi 3`).

**Pertanyaan untuk backend:** bisakah produk diberi field `sku` (nilai dari kontrak AI, misalnya `aqua_botol_600ml`)? Kalau bisa, tautan SKU pindah dari perangkat ke server dan berlaku di semua HP.
