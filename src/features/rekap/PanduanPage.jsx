import { ChevronDownIcon } from '../../components/ui/icons.jsx';
import { SubHeader, SubPage } from '../../components/ui/Page.jsx';

const START = [
  ['Catat penjualan', 'Buka Kasir, ketuk barang yang dibeli, lalu tekan Simpan.'],
  ['Catat barang datang', 'Buka Stok, tekan Stok masuk, isi jumlah dan tanggal EXP di kemasan.'],
  ['Lihat hasilnya', 'Buka Rekap untuk penjualan hari ini, barang laku, dan barang yang perlu tindakan.'],
];

// Each topic opens on tap. Text follows the screens as they are now; update it when a screen changes.
const SECTIONS = [
  {
    title: 'Kasir',
    topics: [
      ['Mencatat penjualan', 'Ketuk barang untuk memasukkannya ke keranjang, ketuk lagi untuk menambah satu. Di HP, keranjang muncul di bawah; tekan Simpan. Di laptop, keranjang ada di kanan; tekan Simpan transaksi.'],
      ['Mencari barang dan kategori', 'Ketik nama barang di kolom cari. Pilih Favorit, Semua, atau satu kategori di atas daftar untuk menyaring barang.'],
      ['Barang timbangan', 'Untuk barang per kilo atau per liter, ketuk barangnya lalu pilih berat yang sering dipakai atau ketik sendiri, misalnya 0,5 atau 2,5. Tekan Masukkan keranjang.'],
      ['Mengubah jumlah atau menghapus barang', 'Di keranjang, pakai tombol + dan − di tiap barang. Kurangi sampai nol untuk mengeluarkan barang dari keranjang.'],
      ['Ketik cepat', 'Di kolom cari, ketik beberapa barang sekaligus, misalnya “telur 2 kg, kopi 3”. Barang yang terbaca bisa langsung dimasukkan ke keranjang. Barang yang tidak dikenal diberi tanda.'],
      ['Stok habis atau kurang', 'Kalau barang yang stoknya habis atau kurang diketuk, aplikasi langsung bertanya. Pilih Batal, jangan dijual, atau Barangnya ada, tetap jual bila barangnya memang ada di rak tapi belum dicatat. Saat menyimpan, selisihnya dicatat sebagai koreksi. Setelah itu catat lewat Stok masuk supaya angkanya benar lagi.'],
    ],
  },
  {
    title: 'Produk',
    topics: [
      ['Menambah barang baru', 'Buka Produk, tekan Tambah. Isi nama, kategori, satuan, dan harga jual. Setelah nama diisi, aplikasi bisa memberi saran kategori dan satuan; tekan Terapkan bila cocok.'],
      ['Mengubah harga atau menghapus barang', 'Buka Produk, pilih barangnya, ubah isinya lalu simpan. Tandai Jadikan favorit supaya barang muncul paling depan di Kasir.'],
    ],
  },
  {
    title: 'Stok dan kedaluwarsa',
    topics: [
      ['Membaca halaman Stok', 'Tiap barang diberi tanda: Kedaluwarsa, Hampir kedaluwarsa, Stok menipis, Belum dicatat, atau Aman. Barang yang paling perlu diurus ada di atas. Pakai chip di atas daftar untuk menyaring.'],
      ['Mencatat barang datang', 'Buka Stok, tekan Stok masuk. Pilih barangnya, isi jumlah dan tanggal EXP di kemasan. Kalau satu barang punya beberapa tanggal EXP, tekan Tambah batch lain.'],
      ['Barang kedaluwarsa', 'Buka Stok, pilih barangnya, lalu pilih batch yang kedaluwarsa. Tekan Pisahkan dari rak atau Retur ke sales. Stok otomatis berkurang.'],
      ['Cek stok fisik', 'Di Stok, tekan Cek stok fisik. Hitung barang di rak, isi jumlahnya, lalu tekan Bandingkan. Selisihnya bisa disesuaikan dengan memilih penyebabnya.'],
    ],
  },
  {
    title: 'AI foto (beta)',
    topics: [
      ['Hitung barang dari foto', 'Buka tab AI, tekan Ambil foto untuk memotret langsung, atau Pilih dari galeri untuk foto yang sudah ada. Foto barang dengan label menghadap kamera dan cahaya terang. Jumlah tiap barang muncul dalam beberapa detik.'],
      ['Barang yang dikenali', 'Saat ini AI baru mengenali 8 barang kemasan, misalnya Aqua 600ml, Indomie Mi Goreng, dan Teh Pucuk Harum. Daftar lengkapnya ada di tab AI. Hasilnya selalu saran: periksa dulu sebelum dicatat.'],
      ['Menghubungkan hasil ke produk', 'Kalau barang hasil foto bertanda Hubungkan, ketuk lalu pilih produk yang sama di katalog. Pilihan ini diingat untuk foto berikutnya.'],
      ['Memakai hasil foto', 'Ketuk barang untuk mencatatnya sebagai stok masuk, atau tekan Masukkan ke keranjang bila barangnya terjual. Jumlahnya masih bisa diubah sebelum disimpan.'],
    ],
  },
  {
    title: 'Rekap dan Dasbor',
    topics: [
      ['Membaca Rekap', 'Pilih Hari ini, 7 hari, atau Bulan ini. Rekap menampilkan total penjualan, grafik per hari, barang laku, dan barang yang perlu tindakan.'],
      ['Riwayat transaksi dan stok', 'Dari Rekap, tekan Lihat semua untuk riwayat transaksi. Riwayat stok masuk dan Mutasi stok ada di Pengaturan.'],
      ['Dasbor insight', 'Dasbor menampilkan penjualan per kategori dan barang berisiko. Tanda Data simulasi berarti angkanya contoh, bukan dari toko.'],
      ['Unggah data sendiri', 'Di Dasbor, tekan Unggah data lalu pilih file CSV dengan kolom yang diminta. File dengan format lain akan ditolak dengan pesan.'],
    ],
  },
  {
    title: 'Pengaturan',
    topics: [
      ['Tanda hampir kedaluwarsa', 'Atur berapa hari sebelum EXP barang mulai diberi tanda Hampir kedaluwarsa. Bawaannya 30 hari.'],
      ['Batas stok menipis', 'Angka bawaan untuk produk baru. Tiap produk bisa diberi batasnya sendiri di Produk.'],
      ['Keluar', 'Tekan Keluar di Pengaturan, atau di bagian bawah menu samping di laptop. Setelah keluar, perlu masuk lagi untuk mencatat.'],
    ],
  },
  {
    title: 'Masalah yang sering terjadi',
    topics: [
      ['Koneksi terputus saat menyimpan', 'Keranjang tidak hilang. Sambungkan sinyal lalu tekan Simpan lagi. Transaksi yang sama tidak akan tercatat dua kali.'],
      ['Aplikasi lambat saat pertama dibuka', 'Server tidur kalau lama tidak dipakai. Saat pertama dibuka bisa sampai 1 menit; tunggu sampai pesan “Server sedang bangun” hilang.'],
      ['Foto tidak terdeteksi', 'Foto ulang lebih dekat, cahaya lebih terang, dan label menghadap kamera. Kalau tetap tidak terbaca, catat manual lewat Stok masuk.'],
      ['Salah mencatat penjualan', 'Transaksi yang sudah disimpan tidak bisa dihapus dari aplikasi. Perbaiki stoknya lewat Cek stok fisik dengan penyebab Salah catat.'],
    ],
  },
];

export default function PanduanPage() {
  return (
    <SubPage wide>
      <SubHeader title="Panduan penggunaan" back="/pengaturan" />

      <section aria-labelledby="mulai" className="rounded-[20px] border border-hairline bg-surface p-4 lg:p-5">
        <h2 id="mulai" className="text-[17px] font-semibold">Mulai dalam 3 langkah</h2>
        <ol className="mt-3 space-y-3">
          {START.map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-kunyit text-sm font-semibold">{i + 1}</span>
              <span>
                <span className="block text-[15px] font-semibold">{title}</span>
                <span className="block text-[13px] text-ink-2">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Desktop: two columns of topic cards, so the guide reads as a page instead of one long list. */}
      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6 lg:gap-y-4 lg:space-y-0">
      {SECTIONS.map(({ title, topics }) => (
        <section key={title} aria-label={title} className="pt-2 lg:pt-0">
          <h2 className="mb-2 text-[17px] font-semibold">{title}</h2>
          <div className="divide-y divide-hairline overflow-hidden rounded-[14px] border border-hairline bg-surface">
            {topics.map(([topic, text]) => (
              <details key={topic} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
                  {topic}
                  <ChevronDownIcon className="size-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180" />
                </summary>
                <p className="px-4 pb-4 text-[15px]/[22px] text-ink-2">{text}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      </div>
    </SubPage>
  );
}
