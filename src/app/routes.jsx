import AsistenPage from '../features/asisten/AsistenPage.jsx';
import DasborPage from '../features/dasbor/DasborPage.jsx';
import KasirPage from '../features/kasir/KasirPage.jsx';
import ProdukFormPage from '../features/produk/ProdukFormPage.jsx';
import ProdukPage from '../features/produk/ProdukPage.jsx';
import PanduanPage from '../features/rekap/PanduanPage.jsx';
import PengaturanPage from '../features/rekap/PengaturanPage.jsx';
import RekapPage from '../features/rekap/RekapPage.jsx';
import { MasukDetailPage, MutasiPage, RiwayatMasukPage, RiwayatTransaksiPage, TransaksiDetailPage } from '../features/rekap/Riwayat.jsx';
import CekStokPage from '../features/stok/CekStokPage.jsx';
import StokDetailPage from '../features/stok/StokDetailPage.jsx';
import StokMasukPage from '../features/stok/StokMasukPage.jsx';
import StokPage from '../features/stok/StokPage.jsx';

// Rute statis harus di atas rute ':id'. tab = halaman utama dengan menu bawah. own = halaman mengurus menu bawahnya sendiri.
export const routes = [
  { path: '/', component: KasirPage, own: true },
  { path: '/produk', component: ProdukPage, tab: true },
  { path: '/produk/baru', component: ProdukFormPage },
  { path: '/produk/:id', component: ProdukFormPage },
  { path: '/ai', component: AsistenPage, tab: true },
  { path: '/stok', component: StokPage, tab: true },
  { path: '/stok/masuk', component: StokMasukPage },
  { path: '/stok/cek', component: CekStokPage },
  { path: '/stok/:id', component: StokDetailPage },
  { path: '/rekap', component: RekapPage, tab: true },
  { path: '/rekap/transaksi', component: RiwayatTransaksiPage },
  { path: '/rekap/transaksi/:id', component: TransaksiDetailPage },
  { path: '/rekap/masuk', component: RiwayatMasukPage },
  { path: '/rekap/masuk/:productId/:date', component: MasukDetailPage },
  { path: '/rekap/mutasi', component: MutasiPage },
  { path: '/pengaturan', component: PengaturanPage },
  { path: '/panduan', component: PanduanPage },
  { path: '/dasbor', component: DasborPage },
];
