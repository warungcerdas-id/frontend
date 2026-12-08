# Kasir Cepat — Rencana Implementasi

**Spec:** dokumen "Analisis Kasir Cepat WarungCerdas" (disetujui 8 Des 2026, tampilan mengikuti mockup).
**Tech:** React 19, Vite, Tailwind CSS 4, Axios, JavaScript.

## Batasan
- Setelah simpan: hanya toast "Tersimpan", tanpa halaman rincian.
- Tidak ada input EXP. Tidak ada chatbot atau AI. Halaman lain bukan bagian ini.
- Stok tidak pernah dikurangi di komponen UI; selalu muat ulang dari service.
- Uang bilangan bulat rupiah; jumlah maksimal 3 desimal.

## Review focus
1. Balasan server hilang lalu "Coba lagi": tidak boleh tercatat dua kali, juga bila keranjang sudah diubah.
2. Ketukan Simpan beruntun: satu transaksi.
3. Keranjang diubah saat sedang menyimpan: perubahan ditolak.
4. "telur 0,5 kg": koma desimal tidak boleh dianggap pemisah barang.
5. "mi 2" cocok ke dua barang: tidak boleh menebak.

## Tugas
1. `features/kasir/lib` (format, cart, quickInput) + tes.
2. `services` (kontrak, Axios, mock, idempotensi) + tes.
3. UI sesuai mockup.
4. Uji browser (18 skenario + tambahan), test log, panduan.
