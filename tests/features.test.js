import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dateShort, dayLong, daysBetween, monthGrid, rangeText, timeText, todayIso } from '../src/lib/dates.js';
import { moneyInput, parseMoney, parseQty } from '../src/lib/parse.js';
import { matchRoute, parseLocation, withQuery } from '../src/app/routing.js';
import { chipText, countFilters, filterRows, stockRows } from '../src/features/stok/lib/status.js';
import { parseCsv, parseDate, parseNumber, readSalesCsv } from '../src/features/dasbor/lib/csv.js';
import { byCategory, filterSales, perDay, periodRange, stockoutForecast } from '../src/features/dasbor/lib/insight.js';
import { validateSettings } from '../src/services/settings.js';
import { findProduct, KNOWN_SKUS, matchProduct, validateImage } from '../src/services/scanService.js';

test('tanggal Indonesia', () => {
  assert.equal(dateShort('2026-12-20'), '20 Des 2026');
  assert.equal(dayLong('2026-06-18'), 'Kamis, 18 Jun 2026');
  assert.equal(rangeText('2026-06-12', '2026-06-18'), '12–18 Jun 2026');
  assert.equal(rangeText('2026-05-28', '2026-06-03'), '28 Mei–3 Jun 2026');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-12-15', '2026-12-20'), 5);
  assert.equal(timeText('2026-06-18T03:42:00Z'), '10.42'); // WIB = UTC+7
  assert.match(todayIso(), /^\d{4}-\d{2}-\d{2}$/);
});

test('kalender mulai Senin dan lengkap per minggu', () => {
  const grid = monthGrid(2026, 11); // Desember 2026 mulai hari Selasa
  assert.equal(grid.length % 7, 0);
  assert.equal(grid.indexOf(1), 1);
  assert.equal(grid.filter(Boolean).length, 31);
});

test('baca harga dan jumlah', () => {
  assert.equal(parseMoney('Rp 15.000'), 15000);
  assert.equal(parseMoney('-500'), -500);
  assert.equal(parseMoney('1.500,50'), 1500.5);
  assert.ok(Number.isNaN(parseMoney('')));
  assert.ok(Number.isNaN(parseMoney('abc')));
  assert.equal(parseQty('1,5'), 1.5);
  assert.equal(parseQty('-1'), -1);
  assert.ok(Number.isNaN(parseQty('')));
  assert.equal(moneyInput('15000'), '15.000');
  assert.equal(moneyInput('-5'), '-5');
});

test('router: rute statis menang dari :id, parameter dibaca', () => {
  const routes = [{ path: '/produk/baru' }, { path: '/produk/:id' }, { path: '/' }];
  assert.equal(matchRoute(routes, '/produk/baru').route.path, '/produk/baru');
  assert.deepEqual(matchRoute(routes, '/produk/p7').params, { id: 'p7' });
  assert.equal(matchRoute(routes, '/tidak/ada'), null);
  assert.equal(matchRoute(routes, '/').route.path, '/');
  assert.deepEqual(parseLocation('/produk/baru?nama=Beras%20ramos'), { path: '/produk/baru', query: { nama: 'Beras ramos' } });
  assert.equal(withQuery('/stok/masuk', { produk: 3, jumlah: '' }), '/stok/masuk?produk=3');
});

const product = (id, name, stock, min = 0) => ({ id, name, stock, lowStockThreshold: min, unit: 'pcs' });
const batch = (productId, remaining, expStatus) => ({ productId, remaining, expStatus });

test('status stok: urutan kedaluwarsa > hampir > menipis > belum dicatat > aman', () => {
  const products = [product('a', 'Mie', 14), product('b', 'Gula', 3, 5), product('c', 'Kopi', 40), product('d', 'Air', 22), product('e', 'Minyak', 8), product('f', 'Baru', 0)];
  const batches = [batch('a', 2, 'expired'), batch('a', 8, 'safe'), batch('a', 4, 'unrecorded'), batch('b', 3, 'safe'), batch('c', 40, 'unrecorded'), batch('d', 22, 'safe'), batch('e', 8, 'near_exp')];
  const rows = stockRows(products, batches);
  assert.deepEqual(rows.map((r) => r.primary), ['expired', 'low', 'unrecorded', 'safe', 'near', 'low']);
  assert.deepEqual(countFilters(rows), { all: 6, low: 2, near: 1, expired: 1, unrecorded: 2 });
  assert.equal(filterRows(rows, 'unrecorded').length, 2);
  assert.equal(filterRows(rows, 'all', 'gul').length, 1);
  assert.deepEqual(filterRows(rows, 'all').map((r) => r.product.name), ['Mie', 'Minyak', 'Gula', 'Baru', 'Kopi', 'Air']);
  assert.equal(chipText(rows[0]), 'Kedaluwarsa');
  assert.equal(chipText(rows[5]), 'Habis');
  assert.equal(chipText({ ...rows[2], primary: 'unrecorded' }), 'Belum dicatat');
  const mixed = stockRows([product('x', 'Mie', 14)], [batch('x', 4, 'unrecorded'), batch('x', 10, 'safe')])[0];
  assert.equal(chipText(mixed), '4 belum dicatat');
});

test('stock rows: nearest expiry date comes from batches that still have stock', () => {
  const b = (remaining, expiredDate) => ({ productId: 'a', remaining, expStatus: 'safe', expiredDate });
  const [row] = stockRows([product('a', 'Mie', 10)], [b(0, '2026-01-01'), b(4, '2027-03-12'), b(6, '2026-12-20'), b(2, null)]);
  assert.equal(row.nearestExp, '2026-12-20');
  assert.equal(stockRows([product('z', 'Telur', 3)], [])[0].nearestExp, null);
});

test('CSV: pemisah, tanda kutip, format Indonesia', () => {
  assert.deepEqual(parseCsv('a;b\n"x;y";2'), [['a', 'b'], ['x;y', '2']]);
  assert.deepEqual(parseCsv('a,b\r\n"he said ""hi""",2\r\n'), [['a', 'b'], ['he said "hi"', '2']]);
  assert.equal(parseNumber('12.500'), 12500);
  assert.equal(parseNumber('Rp 3.500'), 3500);
  assert.equal(parseNumber('2,5'), 2.5);
  assert.ok(Number.isNaN(parseNumber('abc')));
  assert.equal(parseDate('18/06/2026'), '2026-06-18');
  assert.equal(parseDate('2026-06-18 10:42:00'), '2026-06-18');
  assert.equal(parseDate('31/02/2026'), null);
});

test('CSV transaksi: kolom wajib diperiksa, baris rusak dilewati dan dihitung', () => {
  const ok = readSalesCsv('tanggal,produk,jumlah,total\n2026-06-18,Telur,2,58000\n2026-06-18,Kopi,3,6000\nrusak,Mie,1,3500\n', 'a.csv');
  assert.equal(ok.rows.length, 2);
  assert.equal(ok.skipped, 1);
  assert.equal(ok.transactions, 2);
  const noQty = readSalesCsv('tanggal,produk,total\n2026-06-18,Telur,58000\n', 'transaksi_simulasi.csv');
  assert.equal(noQty.error, 'Kolom “jumlah” tidak ada di transaksi_simulasi.csv. Data lama tidak berubah.');
  assert.match(readSalesCsv('', 'k.csv').error, /kosong/);
  assert.match(readSalesCsv('tanggal,produk,jumlah,total\nx,y,z,w\n', 'k.csv').error, /Tidak ada baris/);
  const backend = readSalesCsv('invoice_code,created_at,product_name,quantity,subtotal\nTRX-1,2026-06-18T03:42:00Z,Telur,2,58000\nTRX-1,2026-06-18T03:42:00Z,Kopi,1,2000\n', 'e.csv');
  assert.equal(backend.transactions, 1);
  assert.equal(backend.rows.length, 2);
});

test('Dasbor: periode, filter, kategori, grafik harian', () => {
  assert.deepEqual(periodRange('7d', '2026-06-18'), { from: '2026-06-12', to: '2026-06-18' });
  assert.deepEqual(periodRange('month', '2026-06-18'), { from: '2026-06-01', to: '2026-06-18' });
  const rows = [
    { date: '2026-06-18', product: 'A', qty: 1, total: 100, category: 'Minuman' },
    { date: '2026-06-17', product: 'B', qty: 1, total: 300, category: '' },
    { date: '2026-06-01', product: 'C', qty: 1, total: 50, category: 'Minuman' },
  ];
  const week = filterSales(rows, { from: '2026-06-12', to: '2026-06-18' });
  assert.equal(week.length, 2);
  assert.deepEqual(byCategory(week), [{ category: 'Lainnya', total: 300 }, { category: 'Minuman', total: 100 }]);
  assert.equal(filterSales(rows, { from: '2026-06-01', to: '2026-06-18', category: 'Minuman' }).length, 2);
  const days = perDay(week, '2026-06-16', '2026-06-18');
  assert.deepEqual(days.map((d) => d.total), [0, 300, 100]);
});

test('pengaturan: batas hari 1-365 dan batas stok tidak minus', () => {
  assert.deepEqual(validateSettings({ expDays: 30, minStock: 5 }), {});
  assert.equal(validateSettings({ expDays: 0, minStock: 5 }).expDays, 'Isi 1 sampai 365 hari.');
  assert.equal(validateSettings({ expDays: 366, minStock: 5 }).expDays, 'Isi 1 sampai 365 hari.');
  assert.ok(validateSettings({ expDays: 30, minStock: -1 }).minStock);
});

test('scan: validasi foto dan pencocokan nama produk tanpa menebak', () => {
  assert.equal(validateImage({ type: 'image/jpeg', size: 1000 }), null);
  assert.match(validateImage({ type: 'application/pdf', size: 10 }), /JPG, PNG/);
  assert.match(validateImage({ type: 'image/png', size: 16 * 1024 * 1024 }), /15 MB/);
  assert.match(validateImage(null), /Pilih foto/);
  const list = [{ id: 1, name: 'Aqua Botol 600ml' }, { id: 2, name: 'Indomie Mi Goreng 85g' }, { id: 3, name: 'Indomie Rasa Soto Mie 70g' }];
  assert.equal(matchProduct('Aqua Botol 600ml', list).id, 1);
  assert.equal(matchProduct('aqua botol 600 ml', list).id, 1);
  assert.equal(matchProduct('Mie Sedaap Goreng 90g', list), null);
  assert.equal(matchProduct('Indomie', list), null); // cocok ke dua produk, jangan menebak
});

test('scan: a SKU the owner linked wins over name matching; a stale link is ignored', () => {
  const list = [{ id: 1, name: 'Air mineral 600ml' }, { id: 2, name: 'Aqua Botol 600ml' }];
  const aqua = { sku: 'aqua_botol_600ml', name: 'Aqua Botol 600ml', amount: 3 };
  assert.equal(findProduct(aqua, list).id, 2); // no link: name match
  assert.equal(findProduct(aqua, list, { aqua_botol_600ml: '1' }).id, 1); // linked by the owner, id kept as text
  assert.equal(findProduct(aqua, [{ id: 2, name: 'Aqua Botol 600ml' }], { aqua_botol_600ml: '1' }).id, 2); // linked product deleted
  assert.equal(findProduct({ sku: 'teh_pucuk_harum_350ml', name: 'Teh Pucuk Harum 350ml' }, list, {}), null);
});

test('scan: the 8 known SKUs follow the AI contract', () => {
  assert.equal(KNOWN_SKUS.length, 8);
  assert.equal(new Set(KNOWN_SKUS.map((s) => s.sku)).size, 8);
  assert.deepEqual(KNOWN_SKUS[0], { sku: 'aqua_botol_600ml', name: 'Aqua Botol 600ml' });
});

test('pengaturan tampilan: nilai rusak kembali ke bawaan', async () => {
  const { DEFAULT_DISPLAY, normalizeDisplay } = await import('../src/services/settings.js');
  assert.deepEqual(normalizeDisplay(null), DEFAULT_DISPLAY);
  assert.deepEqual(normalizeDisplay({ textSize: 'raksasa', reduceMotion: 'ya' }), DEFAULT_DISPLAY);
  assert.deepEqual(normalizeDisplay({ textSize: 'xl', reduceMotion: true }), { textSize: 'xl', reduceMotion: true });
});

test('pengaturan tampilan: ukuran teks dan kurangi animasi dipasang ke halaman', async () => {
  const { applyDisplay } = await import('../src/services/settings.js');
  const props = {};
  const root = { style: { setProperty: (k, v) => { props[k] = v; } }, dataset: {} };
  applyDisplay({ textSize: 'l', reduceMotion: true }, root);
  assert.equal(props['--text-zoom'], '1.1');
  assert.equal(root.dataset.motion, 'reduce');
  applyDisplay({ textSize: 'm', reduceMotion: false }, root);
  assert.equal(props['--text-zoom'], '1');
  assert.equal(root.dataset.motion, undefined);
});

test('dasbor: perkiraan stok habis dari rata-rata 14 hari, paling cepat dulu', () => {
  const today = '2026-12-17';
  const rows = [
    { date: '2026-12-17', productId: 1, qty: 14 },  // 1 per day
    { date: '2026-12-10', productId: 2, qty: 28 },  // 2 per day
    { date: '2026-11-01', productId: 3, qty: 99 },  // outside the window
  ];
  const products = [
    { id: 1, name: 'Gula', unit: 'kg', stock: 3 },
    { id: 2, name: 'Telur', unit: 'kg', stock: 3 },
    { id: 3, name: 'Kopi', unit: 'sachet', stock: 10 },
    { id: 4, name: 'Habis', unit: 'pcs', stock: 0 },
  ];
  const out = stockoutForecast(rows, products, today);
  assert.deepEqual(out.map((f) => f.name), ['Telur', 'Gula']);
  assert.equal(out[0].daysLeft, 1.5);
  assert.equal(out[1].perDay, 1);
});
