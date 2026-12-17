# Test log Kasir Cepat

Dijalankan 8 Desember 2026 oleh Claude (AI) untuk Yusuf, di Chromium headless.
Build memakai esbuild dan Tailwind 4 karena Vite tidak tersedia; **belum diuji lewat Vite, di ponsel asli, atau ke backend tim.**
"Lulus (tiruan)" berarti lulus terhadap data atau server tiruan. Ulangi setelah integrasi.
`npm test`: 22/22 lulus. Uji browser: 30/30 pemeriksaan lulus.
Skenario 8 dan 25 sampai 29 berjalan lewat Axios ke **server tiruan yang meniru api-contract.md** (bukan backend asli).

| No | Skenario | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| 1 | Produk tampil | Buka halaman Kasir | Nama, harga, stok tampil | 8 kartu favorit tampil | Lulus (tiruan) |
| 2 | Pencarian | Cari "kopi" | Hanya produk cocok | Hanya Kopi sachet | Lulus (tiruan) |
| 3 | Favorit | Pilih di Favorit, buka Semua | Terpisah, bisa dipilih | Sesuai | Lulus (tiruan) |
| 4 | Tambah ke keranjang | Ketuk Kopi | Badge 1, bar muncul | Badge 1, Rp 2.000 | Lulus (tiruan) |
| 5 | Tambah jumlah | Ketuk + | Total naik | 2, Rp 4.000 | Lulus (tiruan) |
| 6 | Kurangi jumlah | Ketuk − | Total turun | 1, Rp 2.000 | Lulus (tiruan) |
| 7 | Hapus barang | Geser lalu Hapus; − sampai 0 | Barang hilang | Sesuai | Lulus (tiruan) |
| 8 | Total | 2×5.000, 1×12.500, 3×3.000 | Rp 31.500 | Rp 31.500, satu POST sesuai kontrak | Lulus (server tiruan) |
| 9 | Keranjang kosong | Kosongkan, Simpan | Ditolak | Sheet "Keranjang kosong" | Lulus (tiruan) |
| 10 | Melebihi stok | Terigu 5 kg, stok 4 | Peringatan | Selisih 1 kg ditampilkan | Lulus (tiruan) |
| 11 | Batal, ubah jumlah | Pilih di peringatan | Kembali, stok tetap | Stok tetap 4 kg | Lulus (tiruan) |
| 12 | Catat koreksi | Pilih lanjutkan | Tersimpan, koreksi tercatat | Koreksi dicatat, stok −1 kg seperti backend | Lulus (tiruan) |
| 13 | Simpan berhasil | Simpan | Loading, toast, keranjang kosong | Sesuai | Lulus (tiruan) |
| 14 | Stok berkurang | Jual 2 Kopi | Stok turun 2 | 40 → 38 | Lulus (tiruan) |
| 15 | Simpan gagal | Mode offline, Simpan, muat ulang | Keranjang tetap | Sesuai | Lulus (tiruan) |
| 16 | Klik berulang | Tiga klik Simpan | Satu transaksi | Stok turun 1 | Lulus (tiruan) |
| 17 | Tampilan responsif | 360, 768, 1280 px | Tanpa geser horizontal | Sesuai di ketiganya | Lulus (Chromium) |
| 18 | Sesuai backend | Bandingkan dengan database | Data sama | Belum dijalankan ke backend asli | **Belum diuji** |
| 19 | Coba lagi setelah timeout | Balasan hilang, Coba lagi | Tidak ganda | Satu transaksi | Lulus (tiruan) |
| 20 | Berat nol | Isi 0 kg | Ditolak | Tombol nonaktif, ada pesan | Lulus (tiruan) |
| 21 | Ketik cepat | "telur 2 kg, roti 1" | Roti ditandai | Telur Rp 58.000 masuk | Lulus (tiruan) |
| 22 | Gagal memuat | Mode loadfail, Muat ulang | Katalog tampil | Sesuai | Lulus (tiruan) |
| 23 | Koneksi terputus | Matikan jaringan | Peringatan, keranjang tetap | Sesuai | Lulus (tiruan) |
| 24 | Simpan saat katalog gagal | Keranjang lama, Simpan | Tanpa peringatan stok palsu | Sesuai setelah diperbaiki | Lulus (tiruan) |
| 25 | Login | Kosong, sandi salah, benar, muat ulang | Pesan sesuai; sesi bertahan | Sesuai | Lulus (server tiruan) |
| 26 | Stok kurang lewat 409 | Jual melebihi stok, lanjutkan | Peringatan; kirim allow_negative_stock | Sesuai | Lulus (server tiruan) |
| 27 | Balasan hilang, keranjang diubah | Ubah jumlah, Simpan lagi | Tidak dianggap tersimpan | Pengguna diberi tahu transaksi lama sudah tersimpan | Lulus (server tiruan) |
| 28 | Balasan hilang, keranjang sama | Coba lagi | Satu kunci, hasil tersimpan | Sesuai | Lulus (server tiruan) |
| 29 | Sesi habis saat menyimpan | Token dicabut, Simpan | Login; keranjang tetap | Sesuai | Lulus (server tiruan) |

## Bug yang ditemukan dan diperbaiki
- Cek stok fisik: layar Sesuaikan error (`rows` tidak terbawa di fase adjust). Ditemukan oleh uji F08, sudah diperbaiki.
- Katalog gagal dimuat + keranjang lama: stok dianggap 0 sehingga muncul tawaran koreksi yang keliru (skenario 24).

## Lembar uji dengan Pak Dede (belum dilakukan)
| Tugas | Cara lama: waktu / langkah | Aplikasi: waktu / langkah | Perlu dibantu? | Komentar |
|---|---|---|---|---|
| Jual 3 barang favorit | | | | |
| Jual telur setengah kilo | | | | |
| Jual barang yang tidak ada di Favorit | | | | |
| Jual melebihi stok tercatat | | | | |
| Simpan saat sinyal putus, lalu coba lagi | | | | |

## Layar lain (Produk, Stok, Rekap, Dasbor, AI scan foto, Pengaturan, Panduan)
Semua diuji di mode data simulasi, Chromium, lebar 390 px. Belum ada yang diuji ke backend asli, Vite, HP sungguhan, Space AI asli, maupun Pak Dede.

| No | Skenario | Hasil | Status |
|---|---|---|---|
| F01 | Produk: cari tanpa hasil | Pesan "belum ada" + tombol tambah | Lulus (tiruan) |
| F02 | Produk baru: saran AI diterapkan, simpan | Produk tersimpan, kembali ke daftar | Lulus (tiruan) |
| F03 | Produk baru: isian kosong | Pesan validasi | Lulus (tiruan) |
| F04 | Saran AI gagal | Form tetap bisa diisi manual | Lulus (tiruan) |
| F05 | Stok: filter Stok menipis | Hanya barang menipis | Lulus (tiruan) |
| F06 | Pisahkan batch kedaluwarsa | Konfirmasi lalu tercatat | Lulus (tiruan) |
| F07 | Stok masuk satu batch | Stok bertambah, layar selesai | Lulus (tiruan) |
| F08 | Cek stok fisik, selisih, penyesuaian | Tercatat. Endpoint server untuk ini belum ada | Lulus (tiruan) |
| F09 | Rekap: ganti periode | Angka berubah | Lulus (tiruan) |
| F10 | Rekap gagal dimuat | Pesan + Muat ulang | Lulus (tiruan) |
| F11 | Riwayat transaksi, detail | Rincian + stok yang berubah | Lulus (tiruan) |
| F12 | Pengaturan: nilai salah/benar | Ditolak / tersimpan (lokal) | Lulus |
| F13 | AI: foto dihitung, SKU dihubungkan, Stok masuk terisi | Stok masuk terbuka dengan produk dan jumlah dari foto | Lulus (AI tiruan) |
| F14 | AI: foto gagal dan foto kosong | Coba foto lagi / Catat manual, pesan tidak terdeteksi | Lulus (AI tiruan) |
| F15 | Dasbor: CSV salah format | Ditolak dengan pesan | Lulus |
| F16 | Scan foto gagal | Jalur isi manual tersedia | Lulus (AI tiruan) |
| F17 | Tombol kembali browser | Mengikuti rute | Lulus |
| F18 | Keluar | Kembali ke Masuk | Lulus |
| F19 | Tanpa sesi: splash lalu Login | Kasir tidak terbuka sebelum login; sandi salah ditolak, sandi benar masuk | Lulus (tiruan) |
| F20 | AI: hasil foto ke keranjang Kasir | Barang yang terhubung masuk keranjang, Kasir menampilkan pemberitahuan | Lulus (AI tiruan) |

Jalankan: `npm run test:e2e` (butuh `BASE_URL`). Unit test: 36 lulus.
