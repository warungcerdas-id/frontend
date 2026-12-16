import { SubHeader, SubPage } from '../../components/ui/Page.jsx';

const GUIDE = [
  ['Mencatat penjualan', 'Di Kasir, tekan barang yang dibeli. Tekan lagi untuk menambah. Setelah selesai, tekan Simpan.'],
  ['Barang timbangan', 'Tekan barang, pilih berat, lalu tekan Masukkan keranjang.'],
  ['Ketik cepat', 'Di kolom cari Kasir, ketik “telur 2 kg, kopi 3”. Barang yang terbaca bisa langsung dimasukkan ke keranjang.'],
  ['Barang datang', 'Buka Stok, tekan Stok masuk, isi jumlah dan tanggal EXP di kemasan. Kalau satu barang punya beberapa tanggal EXP, tekan Tambah batch lain.'],
  ['Hitung dari foto', 'Di Stok masuk atau Cek stok fisik, tekan Hitung dari foto. Hasilnya hanya saran, periksa dan ubah dulu sebelum dipakai.'],
  ['Barang kedaluwarsa', 'Buka Stok, pilih barang, pilih batch, lalu tekan Pisahkan dari rak atau Retur ke sales.'],
  ['Cek stok fisik', 'Di Stok, tekan Cek stok fisik. Hitung barang di rak, isi jumlahnya, lalu tekan Bandingkan. Selisih bisa disesuaikan dengan penyebabnya.'],
  ['Kalau koneksi terputus', 'Keranjang tidak hilang. Sambungkan sinyal lalu tekan Simpan lagi. Transaksi tidak akan tercatat dua kali.'],
];

export default function PanduanPage() {
  return (
    <SubPage>
      <SubHeader title="Panduan penggunaan" back="/pengaturan" />
      <div className="space-y-4">
        {GUIDE.map(([title, text]) => (
          <section key={title}>
            <h2 className="text-[15px] font-semibold">{title}</h2>
            <p className="text-[13px] text-ink-2">{text}</p>
          </section>
        ))}
      </div>
    </SubPage>
  );
}
