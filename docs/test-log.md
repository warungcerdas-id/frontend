# Test log Kasir Cepat

Dijalankan 8 Desember 2026 oleh Claude (AI) untuk Yusuf, di Chromium headless.
Build memakai esbuild dan Tailwind 4 karena Vite tidak tersedia; **belum diuji lewat Vite, di ponsel asli, atau ke backend tim.**
"Lulus (tiruan)" berarti lulus terhadap data atau server tiruan. Ulangi setelah integrasi.
`npm test`: 15/15 lulus. Uji browser: 25/25 pemeriksaan lulus.

| No | Skenario | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| 1 | Produk tampil | Buka halaman Kasir | Nama, harga, stok tampil | 8 kartu favorit tampil | Lulus (tiruan) |
| 2 | Pencarian | Cari "kopi" | Hanya produk cocok | Hanya Kopi sachet | Lulus (tiruan) |
| 3 | Favorit | Pilih di Favorit, buka Semua | Terpisah, bisa dipilih | Sesuai | Lulus (tiruan) |
| 4 | Tambah ke keranjang | Ketuk Kopi | Badge 1, bar muncul | Badge 1, Rp 2.000 | Lulus (tiruan) |
| 5 | Tambah jumlah | Ketuk + | Total naik | 2, Rp 4.000 | Lulus (tiruan) |
| 6 | Kurangi jumlah | Ketuk − | Total turun | 1, Rp 2.000 | Lulus (tiruan) |
| 7 | Hapus barang | Geser lalu Hapus; − sampai 0 | Barang hilang | Sesuai | Lulus (tiruan) |
| 8 | Total | 2×5.000, 1×12.500, 3×3.000 | Rp 31.500 | Rp 31.500, satu POST | Lulus (tiruan) |
| 9 | Keranjang kosong | Kosongkan, Simpan | Ditolak | Sheet "Keranjang kosong" | Lulus (tiruan) |
| 10 | Melebihi stok | Terigu 5 kg, stok 4 | Peringatan | Selisih 1 kg ditampilkan | Lulus (tiruan) |
| 11 | Batal, ubah jumlah | Pilih di peringatan | Kembali, stok tetap | Stok tetap 4 kg | Lulus (tiruan) |
| 12 | Catat koreksi | Pilih lanjutkan | Tersimpan, koreksi tercatat | Selisih 1 kg, stok 0 | Lulus (tiruan) |
| 13 | Simpan berhasil | Simpan | Loading, toast, keranjang kosong | Sesuai | Lulus (tiruan) |
| 14 | Stok berkurang | Jual 2 Kopi | Stok turun 2 | 40 → 38 | Lulus (tiruan) |
| 15 | Simpan gagal | Mode offline, Simpan, muat ulang | Keranjang tetap | Sesuai | Lulus (tiruan) |
| 16 | Klik berulang | Tiga klik Simpan | Satu transaksi | Stok turun 1 | Lulus (tiruan) |
| 17 | Tampilan responsif | 360, 768, 1280 px | Tanpa geser horizontal | Sesuai di ketiganya | Lulus (Chromium) |
| 18 | Sesuai backend | Bandingkan dengan database | Data sama | Backend belum ada | **Belum diuji** |
| 19 | Coba lagi setelah timeout | Balasan hilang, Coba lagi | Tidak ganda | Satu transaksi | Lulus (tiruan) |
| 20 | Berat nol | Isi 0 kg | Ditolak | Tombol nonaktif, ada pesan | Lulus (tiruan) |
| 21 | Ketik cepat | "telur 2 kg, roti 1" | Roti ditandai | Telur Rp 58.000 masuk | Lulus (tiruan) |
| 22 | Gagal memuat | Mode loadfail, Muat ulang | Katalog tampil | Sesuai | Lulus (tiruan) |
| 23 | Koneksi terputus | Matikan jaringan | Peringatan, keranjang tetap | Sesuai | Lulus (tiruan) |
| 24 | Simpan saat katalog gagal | Keranjang lama, Simpan | Tanpa peringatan stok palsu | Sesuai setelah diperbaiki | Lulus (tiruan) |

## Bug yang ditemukan dan diperbaiki
- Katalog gagal dimuat + keranjang lama: stok dianggap 0 sehingga muncul tawaran koreksi yang keliru (skenario 24).

## Lembar uji dengan Pak Dede (belum dilakukan)
| Tugas | Cara lama: waktu / langkah | Aplikasi: waktu / langkah | Perlu dibantu? | Komentar |
|---|---|---|---|---|
| Jual 3 barang favorit | | | | |
| Jual telur setengah kilo | | | | |
| Jual barang yang tidak ada di Favorit | | | | |
| Jual melebihi stok tercatat | | | | |
| Simpan saat sinyal putus, lalu coba lagi | | | | |
