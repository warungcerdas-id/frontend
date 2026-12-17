# feat(kasir): modul Kasir Cepat

## Isi
- Katalog, favorit, kategori, pencarian, ketik cepat
- Keranjang, barang timbang, peringatan stok dengan koreksi
- Simpan transaksi: anti klik ganda, idempotensi, keranjang bertahan saat gagal
- Service Axios sesuai `api-contract.md`, login sementara, dan data tiruan (`VITE_USE_MOCK`)

## Diuji
`npm test` 22/22, uji browser 30/30 terhadap data tiruan dan server tiruan sesuai kontrak (bukan backend asli). Rincian: `docs/test-log.md`.

## Sebelum merge
- [ ] `npm install && npm run build` (belum pernah dijalankan)
- [ ] Commit `package-lock.json`
- [ ] Yasyfi membahas `docs/catatan-integrasi-backend.md` (6 pertanyaan terbuka)
- [ ] Uji sekali ke backend sungguhan (URL Render), lalu isi skenario 18 di test log
- [ ] Hamim meninjau `src/components/ui` dan `src/app`

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Cv1wMpgs81pz3uzqoc7uoq
