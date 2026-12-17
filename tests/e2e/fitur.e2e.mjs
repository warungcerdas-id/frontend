// Uji alur semua layar di mode mock (data simulasi). Jalankan: BASE_URL=... node tests/e2e/fitur.e2e.mjs
import { chromium } from 'playwright';
const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const browser = await chromium.launch();
const results = [], errors = [];
const DESKTOP = { width: 1440, height: 900 };
// Mock mode needs a session like the real app. session: false = start signed out. Reduced motion skips the splash intro.
async function check(no, name, fn, { hash = '/', query = '', viewport, session = true } = {}) {
  const ctx = await browser.newContext({ ...(viewport ? { viewport } : { viewport: { width: 390, height: 800 }, hasTouch: true }), reducedMotion: 'reduce' });
  if (session) await ctx.addInitScript(() => { if (!sessionStorage.getItem('e2e-started')) { sessionStorage.setItem('e2e-started', '1'); localStorage.setItem('wc_token', 'mock-token'); } });
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(`${no}: ${e.message}`));
  try { await page.goto(`${BASE}/${query}#${hash}`); await fn(page); results.push({ no, name, ok: true }); }
  catch (e) { results.push({ no, name, ok: false, why: e.message.split('\n')[0] + ' || ' + (await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160) }); }
  await ctx.close();
}
const see = (p, t) => p.getByText(t).first().waitFor();
const btn = (p, n) => p.getByRole('button', { name: n });
const dlg = (p) => p.locator('dialog[open]');
const settle = (p) => dlg(p).evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished)));

await check('F01', 'Produk: cari dan filter kosong menampilkan pesan', async (p) => {
  await see(p, 'Air mineral 600ml'); await p.getByLabel('Cari produk').fill('zzzz'); await see(p, /belum ada/);
}, { hash: '/produk' });

await check('F02', 'Produk baru: saran AI terisi, lalu simpan, kembali ke Produk dengan toast', async (p) => {
  await p.getByLabel('Nama produk').fill('Beras ramos'); await p.getByLabel('Nama produk').blur();
  await btn(p, 'Terapkan').click(); await see(p, /Dari saran AI/);
  await p.getByLabel('Harga jual').fill('15000');
  await btn(p, 'Simpan produk').click(); await see(p, /Beras ramos tersimpan/);
}, { hash: '/produk/baru' });

await check('F03', 'Produk baru: validasi nama/kategori/satuan/harga kosong', async (p) => {
  await btn(p, 'Simpan produk').click(); await see(p, /wajib|Isi |Pilih /);
}, { hash: '/produk/baru' });

await check('F04', 'Produk baru: AI gagal, form tetap bisa diisi manual', async (p) => {
  await p.getByLabel('Nama produk').fill('Beras ramos'); await p.getByLabel('Nama produk').blur();
  await see(p, /Saran otomatis tidak bisa dimuat/);
}, { hash: '/produk/baru', query: '?mock=aifail' });

await check('F05', 'Stok: filter Stok menipis', async (p) => {
  await see(p, 'Air mineral 600ml'); await btn(p, /^Stok menipis/).first().click(); await see(p, 'Terigu');
  if (await p.getByText('Air mineral 600ml').count()) throw new Error('filter tidak menyaring');
}, { hash: '/stok' });

await check('F06', 'Stok detail: pisahkan batch kedaluwarsa dari rak', async (p) => {
  await see(p, 'Mie instan'); await p.getByText('Mie instan').first().click(); await see(p, 'Stok tercatat');
  await p.getByText(/17 Nov 2026/).first().click(); await settle(p); await btn(p, 'Pisahkan dari rak').click(); await settle(p); await btn(p, 'Ya, pisahkan').click(); await see(p, /dipisah/i);
}, { hash: '/stok' });

await check('F07', 'Stok masuk: simpan satu batch, layar selesai', async (p) => {
  await p.getByText('Air mineral 600ml').first().click();
  await p.getByLabel('Jumlah').first().fill('12'); await btn(p, 'Simpan stok masuk').click(); await see(p, /bertambah/);
}, { hash: '/stok/masuk' });

await check('F08', 'Cek stok fisik: selisih terdeteksi lalu penyesuaian tersimpan', async (p) => {
  await p.locator('input').first().fill('20'); await btn(p, 'Bandingkan').click(); await btn(p, /^Sesuaikan/).click();
  await btn(p, 'Simpan penyesuaian').click(); await see(p, /Stok sudah sesuai rak/);
}, { hash: '/stok/cek' });

await check('F09', 'Rekap: ganti periode ke Bulan ini', async (p) => {
  await see(p, 'Penjualan'); await btn(p, 'Bulan ini').click(); await see(p, /Des 2026/);
}, { hash: '/rekap' });

await check('F10', 'Rekap: gagal muat menampilkan Coba lagi', async (p) => { await see(p, 'Muat ulang'); }, { hash: '/rekap', query: '?mock=loadfail' });

await check('F11', 'Riwayat transaksi: buka detail', async (p) => {
  await see(p, 'Riwayat transaksi'); await p.locator('main li button, main li a').first().click(); await see(p, /Stok yang berubah/);
}, { hash: '/rekap/transaksi' });

await check('F12', 'Pengaturan: nilai tidak valid ditolak, nilai valid tersimpan', async (p) => {
  const f = p.locator('input').first(); await f.fill('0'); await btn(p, 'Simpan pengaturan').click(); await see(p, /minimal|Isi|antara|harus/);
  await f.fill('45'); await btn(p, 'Simpan pengaturan').click(); await see(p, /tersimpan|Tersimpan/);
}, { hash: '/pengaturan' });

await check('F13', 'AI: foto dihitung, SKU dihubungkan ke produk, lalu Stok masuk terisi', async (p) => {
  await see(p, /Baru mengenali 8 barang/);
  await p.setInputFiles('input[type=file]', { name: 'f.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
  await see(p, '4 barang terdeteksi');
  await btn(p, /Aqua Botol 600ml/).click();
  await dlg(p).getByRole('button', { name: /Air mineral 600ml/ }).click();
  await see(p, 'Aqua Botol 600ml terhubung');
  await btn(p, /Aqua Botol 600ml/).click();
  await dlg(p).getByRole('button', { name: 'Catat stok masuk 3 botol' }).click();
  await p.waitForURL(/#\/stok\/masuk\?produk=air&jumlah=3$/);
  await see(p, 'Air mineral 600ml');
}, { hash: '/ai' });

await check('F14', 'AI: foto gagal dan foto kosong punya jalan keluar', async (p) => {
  await p.setInputFiles('input[type=file]', { name: 'f.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
  await btn(p, 'Coba foto lagi').waitFor(); await btn(p, 'Catat manual').waitFor();
  await p.goto(`${BASE}/?mock=scanempty#/ai`);
  await p.setInputFiles('input[type=file]', { name: 'f.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
  await see(p, /Produk tidak terdeteksi/);
}, { hash: '/ai', query: '?mock=scanfail' });

await check('F19', 'Tanpa sesi: splash lalu Login, Kasir tidak terbuka', async (p) => {
  await p.getByLabel('Username').waitFor();
  if (await p.getByRole('navigation', { name: 'Menu utama' }).count()) throw new Error('app opened without login');
  await p.getByLabel('Username').fill('pakdede'); await p.getByLabel('Kata sandi').fill('salah');
  await btn(p, 'Masuk').click(); await see(p, 'Username atau kata sandi salah');
  await p.getByLabel('Kata sandi').fill('password123'); await btn(p, 'Masuk').click();
  await see(p, 'Hari ini');
}, { session: false });

await check('F20', 'AI: hasil foto yang terhubung masuk keranjang Kasir', async (p) => {
  await p.evaluate(() => localStorage.setItem('wc_scan_links', JSON.stringify({ aqua_botol_600ml: 'air', indomie_mi_goreng_85g: 'mie' })));
  await p.reload();
  await p.setInputFiles('input[type=file]', { name: 'f.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
  await btn(p, 'Masukkan 2 barang ke keranjang').click();
  await see(p, '2 barang masuk keranjang');
  await p.getByRole('button', { name: /2 barang · lihat keranjang/ }).waitFor();
}, { hash: '/ai' });

await check('F15', 'Dasbor: unggah CSV salah format ditolak dengan pesan', async (p) => {
  await btn(p, 'Unggah data').first().click();
  await p.setInputFiles('input[type=file]', { name: 'x.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,2\n') });
  await see(p, /kolom|format|tidak sesuai/i);
}, { hash: '/dasbor' });

await check('F16', 'Scan: foto gagal menampilkan jalur isi manual', async (p) => {
  await btn(p, /Hitung dari foto/).first().click();
  await p.setInputFiles('input[type=file]', { name: 'f.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) });
  await see(p, /Isi manual|Coba foto lagi/);
}, { hash: '/stok/masuk', query: '?mock=scanfail' });

await check('F17', 'Navigasi: tombol kembali browser mengikuti rute', async (p) => {
  await p.evaluate(() => { location.hash = '#/stok'; }); await see(p, 'Stok masuk');
  await p.evaluate(() => { location.hash = '#/rekap'; }); await see(p, 'Penjualan'); await p.goBack(); await see(p, 'Stok masuk');
});

await check('F18', 'Keluar: logout kembali ke Masuk', async (p) => {
  await p.evaluate(() => { location.hash = '#/pengaturan'; }); await btn(p, 'Keluar').click(); await btn(p, 'Keluar').last().click().catch(() => {});
  await p.getByLabel('Username').waitFor();
});

await check('D01', 'Desktop: rail replaces bottom nav, cart panel saves a sale', async (p) => {
  const rail = p.getByRole('navigation', { name: 'Menu utama' }).filter({ hasText: 'Atur' });
  await rail.waitFor();
  if ((await p.getByRole('navigation', { name: 'Menu utama' }).filter({ visible: true }).count()) !== 1) throw new Error('bottom nav still visible');
  const panel = p.getByRole('complementary', { name: 'Keranjang' });
  await see(p, 'Air mineral 600ml'); await p.getByRole('button', { name: /^Air mineral 600ml/ }).click();
  await panel.getByText('2 × Rp 4.000').or(panel.getByText('1 × Rp 4.000')).waitFor();
  await panel.getByRole('button', { name: 'Simpan transaksi' }).click(); await see(p, /Tersimpan, Rp/);
}, { viewport: DESKTOP });

await check('D02', 'Desktop: stock list is a table with nearest expiry', async (p) => {
  const table = p.getByRole('table', { name: 'Saldo stok' });
  await table.getByRole('columnheader', { name: 'EXP terdekat' }).waitFor();
  await table.getByRole('row').filter({ hasText: 'Mie instan' }).click(); await see(p, 'Batch');
}, { hash: '/stok', viewport: DESKTOP });

await check('D04', 'Desktop: stock detail opens in a side panel and Escape closes it', async (p) => {
  await p.getByRole('table', { name: 'Saldo stok' }).getByRole('row').filter({ hasText: 'Mie instan' }).click();
  const panel = p.getByRole('complementary', { name: 'Mie instan' });
  await panel.getByRole('heading', { name: 'Batch', exact: true }).waitFor();
  if (!p.url().includes('pilih=')) throw new Error('selection not in the URL');
  await p.keyboard.press('Escape'); await panel.waitFor({ state: 'detached' });
}, { hash: '/stok', viewport: DESKTOP });

await check('D05', 'Desktop: add product in the side panel, list updates', async (p) => {
  await btn(p, 'Tambah').click();
  const panel = p.getByRole('complementary', { name: 'Tambah produk' });
  await panel.getByLabel('Nama produk').fill('Beras ramos'); await panel.getByLabel('Nama produk').blur();
  await panel.getByRole('button', { name: 'Terapkan' }).click();
  await panel.getByLabel('Harga jual').fill('15000');
  await panel.getByRole('button', { name: 'Simpan produk' }).click();
  await see(p, /Beras ramos tersimpan/); await panel.waitFor({ state: 'detached' });
  await p.getByRole('table', { name: 'Daftar produk' }).getByText('Beras ramos').waitFor();
}, { hash: '/produk', viewport: DESKTOP });

await check('D03', 'Desktop: weighed item opens a centered dialog', async (p) => {
  await p.locator('main li button', { hasText: '12 kg' }).click(); await settle(p);
  const box = await dlg(p).boundingBox();
  if (Math.round(box.width) !== 440 || box.y < 50) throw new Error(`dialog ${JSON.stringify(box)}`);
}, { viewport: DESKTOP });

for (const r of results) console.log(`${r.ok ? 'LULUS' : 'GAGAL'} ${r.no} ${r.name}${r.ok ? '' : '  -> ' + r.why}`);
console.log(`pageerror: ${errors.length}`, errors.join('\n'));
console.log(`${results.filter((r) => r.ok).length}/${results.length} lulus`);
await browser.close();
process.exit(results.every((r) => r.ok) && !errors.length ? 0 : 1);
