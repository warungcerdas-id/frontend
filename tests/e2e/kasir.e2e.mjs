// Uji alur di browser. BASE_URL = app mode mock; API_URL = app mode API yang menunjuk stub-server.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const API_APP = process.env.API_URL;
const STUB = process.env.STUB_URL ?? 'http://localhost:4100/api/v1';

const browser = await chromium.launch();
const results = [];
const errors = [];

async function check(no, name, fn, { url = BASE, query = '', width = 390 } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: width < 500, reducedMotion: 'reduce' });
  // Mock mode needs a session like the real app; the API-mode tests sign in themselves.
  if (url === BASE) await context.addInitScript(() => { if (!sessionStorage.getItem('e2e-started')) { sessionStorage.setItem('e2e-started', '1'); localStorage.setItem('wc_token', 'mock-token'); } });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => errors.push(`${no}: ${e.message}`));
  try {
    await page.goto(url + query);
    const actual = await fn(page, context);
    results.push({ no, name, status: 'Lulus', actual });
  } catch (e) {
    results.push({ no, name, status: 'Gagal', actual: e.message.split('\n')[0] });
  }
  await context.close();
}

const tile = (page, name) => page.locator('main li button').filter({ hasText: name });
const bar = (page) => page.getByRole('button', { name: /barang · lihat keranjang/ });
const dialog = (page) => page.locator('dialog[open]');
const see = (page, text) => page.getByText(text).first().waitFor();

const openCart = async (page) => {
  await bar(page).click();
  await dialog(page).evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished))); // tunggu panel diam
};
const weigh = async (page, name, digits) => {
  await tile(page, name).click();
  for (const d of digits) await dialog(page).getByRole('button', { name: d, exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Masukkan keranjang' }).click();
};
// Going past recorded stock asks right away; the owner confirms the goods are on the shelf.
const confirmOver = (page) => dialog(page).getByRole('button', { name: 'Barangnya ada, tetap jual' }).click();

await check(1, 'Produk tampil', async (page) => {
  await tile(page, 'Air mineral').waitFor();
  const text = await tile(page, 'Air mineral').innerText();
  assert.match(text, /Rp 4\.000/);
  assert.match(text, /24 botol/);
  return `${await page.locator('main li').count()} kartu favorit; nama, harga, stok tampil`;
});
await check(2, 'Pencarian', async (page) => {
  await page.getByRole('searchbox').fill('kopi');
  await tile(page, 'Kopi').waitFor();
  assert.equal(await page.locator('main li').count(), 1);
  return 'Hanya Kopi sachet tampil';
});
await check(3, 'Favorit dan kategori', async (page) => {
  await tile(page, 'Kopi').waitFor();
  assert.equal(await tile(page, 'Beras').count(), 0);
  await tile(page, 'Kopi').click();
  await see(page, '1 barang · lihat keranjang');
  await page.getByRole('button', { name: /^Semua/ }).click();
  await tile(page, 'Beras').waitFor();
  return 'Favorit terpisah dari Semua; barang favorit masuk keranjang';
});
await check(4, 'Tambah ke keranjang', async (page) => {
  await tile(page, 'Kopi').click();
  await see(page, '1 barang · lihat keranjang');
  assert.match(await bar(page).innerText(), /Rp 2\.000/);
  return 'Badge 1, bar keranjang Rp 2.000';
});
await check(5, 'Tambah jumlah', async (page) => {
  await tile(page, 'Kopi').click();
  await openCart(page);
  await dialog(page).getByRole('button', { name: 'Tambah Kopi sachet' }).click();
  await dialog(page).getByText('Rp 4.000', { exact: true }).first().waitFor();
  return 'Jumlah 2, total Rp 4.000';
});
await check(6, 'Kurangi jumlah', async (page) => {
  await tile(page, 'Kopi').click();
  await tile(page, 'Kopi').click();
  await openCart(page);
  await dialog(page).getByRole('button', { name: 'Kurangi Kopi sachet' }).click();
  await dialog(page).getByText('1 × Rp 2.000').waitFor();
  return 'Jumlah 1, total Rp 2.000';
});
await check(7, 'Hapus barang', async (page) => {
  await tile(page, 'Kopi').click();
  await tile(page, 'Air mineral').click();
  await openCart(page);
  const row = dialog(page).locator('li').filter({ hasText: 'Kopi' });
  const box = await row.boundingBox();
  await page.mouse.move(box.x + 90, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.up();
  await row.getByRole('button', { name: 'Hapus' }).click();
  assert.equal(await dialog(page).locator('li').count(), 1);
  await dialog(page).getByRole('button', { name: 'Kurangi Air mineral 600ml' }).click();
  assert.equal(await dialog(page).locator('li').count(), 0);
  return 'Hapus lewat geser dan lewat tombol kurang sampai 0';
});
await check(9, 'Keranjang kosong', async (page) => {
  await tile(page, 'Kopi').click();
  await openCart(page);
  await dialog(page).getByRole('button', { name: 'Kurangi Kopi sachet' }).click();
  await dialog(page).getByRole('button', { name: 'Simpan transaksi' }).click();
  await see(page, 'Pilih minimal satu barang');
  return 'Ditolak: sheet "Keranjang kosong"';
});
await check(10, 'Melebihi stok', async (page) => {
  await weigh(page, 'Terigu', '5');
  await see(page, 'Stok Terigu tinggal 4 kg');
  await confirmOver(page);
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await see(page, 'Stok Terigu kurang');
  await see(page, /Tercatat 4 kg, di keranjang 5 kg/);
  return 'Peringatan: tercatat 4 kg, di keranjang 5 kg, selisih 1 kg';
});
await check(11, 'Batal, ubah jumlah', async (page) => {
  await weigh(page, 'Terigu', '5');
  await confirmOver(page);
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Batal, ubah jumlah' }).click();
  await dialog(page).getByRole('heading', { name: 'Keranjang' }).waitFor();
  await see(page, 'Sisa 4 kg · menipis');
  return 'Kembali ke keranjang; stok tetap 4 kg';
});
await check(12, 'Catat koreksi', async (page) => {
  await weigh(page, 'Terigu', '5');
  await confirmOver(page);
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Lanjutkan, catat koreksi' }).click();
  await see(page, 'Selisih stok dicatat sebagai koreksi.');
  await see(page, 'Stok tercatat -1 kg, perlu dicek');
  return 'Tersimpan, koreksi dicatat (data tiruan), stok -1 kg seperti backend';
});
await check(13, 'Simpan berhasil', async (page) => {
  await tile(page, 'Kopi').click();
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await see(page, 'Menyimpan...');
  await see(page, 'Tersimpan, Rp 2.000');
  assert.equal(await bar(page).count(), 0);
  return 'Indikator "Menyimpan...", toast "Tersimpan, Rp 2.000", keranjang kosong';
});
await check(14, 'Stok berkurang', async (page) => {
  await tile(page, 'Kopi').click();
  await tile(page, 'Kopi').click();
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await see(page, '38 sachet');
  await see(page, 'Hari ini · 17 transaksi');
  return 'Stok 40 menjadi 38; transaksi hari ini 16 menjadi 17 (data tiruan)';
});
await check(15, 'Simpan gagal', async (page) => {
  await tile(page, 'Kopi').click();
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await dialog(page).getByRole('alert').waitFor();
  assert.equal(await dialog(page).locator('li').count(), 1);
  await page.reload();
  await see(page, '1 barang · lihat keranjang');
  return 'Pesan gagal; keranjang tetap ada, juga setelah dimuat ulang';
}, { query: '?mock=offline' });
await check(16, 'Klik berulang', async (page) => {
  await tile(page, 'Kopi').click();
  await page.getByRole('button', { name: 'Simpan', exact: true }).evaluate((b) => { b.click(); b.click(); b.click(); });
  await see(page, 'Tersimpan, Rp 2.000');
  await see(page, 'Hari ini · 17 transaksi');
  await see(page, '39 sachet');
  return 'Tiga klik, satu transaksi (stok turun 1)';
});
for (const width of [360, 768, 1280]) {
  await check(17, `Tampilan lebar ${width}px`, async (page) => {
    await tile(page, 'Kopi').click();
    const noScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert.ok(await noScroll());
    // From 1024 px the cart is a fixed side panel instead of a sheet (Figma D7).
    const cart = width >= 1024 ? page.getByRole('complementary', { name: 'Keranjang' }) : (await openCart(page), dialog(page));
    assert.ok(await noScroll());
    assert.ok(await cart.getByRole('button', { name: 'Simpan transaksi' }).isVisible());
    return `Tanpa geser horizontal, tombol Simpan terlihat (${width}px, Chromium)`;
  }, { width });
}
await check(19, 'Coba lagi setelah timeout', async (page) => {
  await tile(page, 'Kopi').click();
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Coba lagi' }).click();
  await see(page, 'Tersimpan, Rp 2.000');
  await see(page, '39 sachet');
  await see(page, 'Hari ini · 17 transaksi');
  return 'Balasan pertama hilang; coba lagi tidak menambah transaksi';
}, { query: '?mock=timeout' });
await check(20, 'Berat nol', async (page) => {
  await tile(page, 'Telur').click();
  await dialog(page).getByRole('button', { name: '0', exact: true }).click();
  await see(page, 'Berat harus lebih dari 0');
  assert.ok(await dialog(page).getByRole('button', { name: 'Masukkan keranjang' }).isDisabled());
  return 'Pesan tampil, tombol nonaktif';
});
await check(21, 'Ketik cepat', async (page) => {
  await tile(page, 'Kopi').waitFor();
  await page.getByRole('searchbox').fill('telur 2 kg, roti 1');
  await see(page, 'belum ada di katalog');
  await page.getByRole('button', { name: 'Masukkan 1 barang' }).click();
  assert.match(await bar(page).innerText(), /Rp 58\.000/);
  return 'Telur 2 kg masuk (Rp 58.000); "roti" ditandai belum ada';
});
await check(22, 'Gagal memuat lalu muat ulang', async (page) => {
  await see(page, 'Barang belum bisa dimuat');
  await page.getByRole('button', { name: 'Muat ulang' }).click();
  await tile(page, 'Kopi').waitFor();
  return 'Pesan gagal, Muat ulang berhasil';
}, { query: '?mock=loadfail' });
await check(23, 'Koneksi terputus', async (page, context) => {
  await tile(page, 'Kopi').click();
  await context.setOffline(true);
  await see(page, 'Koneksi terputus');
  await see(page, '1 barang · lihat keranjang');
  return 'Toast koneksi terputus, keranjang tetap';
});

await check(24, 'Simpan saat katalog gagal dimuat', async (page) => {
  await page.evaluate(() => localStorage.setItem('wc_cart', JSON.stringify({
    key: null, lines: [{ productId: 'kopi', name: 'Kopi sachet', unit: 'sachet', isWeighed: false, unitPrice: 2000, qty: 1 }],
  })));
  await page.reload();
  await see(page, 'Barang belum bisa dimuat');
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await page.waitForTimeout(100);
  assert.equal(await page.getByText(/Stok .* kurang/).count(), 0);
  await see(page, 'Tersimpan, Rp 2.000');
  return 'Tidak muncul peringatan stok palsu; server (tiruan) yang memeriksa stok';
}, { query: '?mock=loadfail' });

if (API_APP) {
  const stub = (path, body) => fetch(`${STUB.replace('/api/v1', '')}${path}`, { method: 'POST', body: JSON.stringify(body ?? {}) }).then((r) => r.json());
  const login = async (page) => {
    await page.getByLabel('Username').fill('pakdede');
    await page.getByLabel('Kata sandi').fill('password123');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await tile(page, 'Barang A').waitFor();
  };
  const save = (page) => page.getByRole('button', { name: 'Simpan', exact: true }).click();
  const calls = () => fetch(`${STUB.replace('/api/v1', '')}/_log`).then((r) => r.json());

  await check(25, 'Login: kosong, salah, benar', async (page) => {
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await see(page, 'Isi username.');
    await see(page, 'Isi kata sandi.');
    await page.getByLabel('Username').fill('pakdede');
    await page.getByLabel('Kata sandi').fill('salah');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await see(page, 'Username atau kata sandi salah');
    await page.getByLabel('Kata sandi').fill('password123');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await tile(page, 'Barang A').waitFor();
    await page.reload();
    await tile(page, 'Barang A').waitFor();
    return 'Pesan isian kosong, pesan salah sandi, masuk berhasil, sesi bertahan setelah dimuat ulang';
  }, { url: API_APP });

  await check(8, 'Total 31.500 lewat Axios ke backend tiruan', async (page) => {
    await login(page);
    await stub('/_state', { calls: [] });
    for (const [name, times] of [['Barang A', 2], ['Barang B', 1], ['Barang C', 3]]) {
      for (let i = 0; i < times; i += 1) await tile(page, name).click();
    }
    assert.match(await bar(page).innerText(), /Rp 31\.500/);
    await save(page);
    await see(page, 'Tersimpan, Rp 31.500');
    await see(page, '18 pcs');
    await see(page, /Hari ini · \d+ transaksi/);
    const [call, ...rest] = await calls();
    assert.equal(rest.length, 0);
    assert.ok(call.idempotency_key.length >= 8);
    assert.deepEqual(call.items, [{ product_id: 1, quantity: 2 }, { product_id: 2, quantity: 1 }, { product_id: 3, quantity: 3 }]);
    assert.equal(call.allow_negative_stock, false);
    return 'Total Rp 31.500; satu POST: idempotency_key, items product_id dan quantity, tanpa harga; stok dimuat ulang';
  }, { url: API_APP });

  await check(26, 'Stok kurang: 409 lalu koreksi', async (page) => {
    await login(page);
    for (let i = 0; i < 3; i += 1) await tile(page, 'Barang D').click();
    await confirmOver(page);
    await save(page);
    await see(page, 'Stok Barang D kurang');
    await see(page, /Tercatat 2 pcs, di keranjang 3 pcs/);
    await dialog(page).getByRole('button', { name: 'Lanjutkan, catat koreksi' }).click();
    await see(page, 'Selisih stok dicatat sebagai koreksi.');
    const sent = (await calls()).at(-1);
    assert.equal(sent.allow_negative_stock, true);
    return 'Peringatan dari 409, lanjut mengirim allow_negative_stock=true, koreksi dicatat';
  }, { url: API_APP });

  await check(27, 'Balasan hilang, keranjang diubah, coba lagi', async (page) => {
    await login(page);
    await tile(page, 'Barang A').click();
    await stub('/_state', { dropReplies: 99 });
    await save(page);
    await dialog(page).getByRole('alert').waitFor();
    await stub('/_state', { dropReplies: 0 });
    await dialog(page).getByRole('button', { name: 'Tambah Barang A' }).click();
    await dialog(page).getByRole('button', { name: 'Simpan transaksi' }).click();
    await see(page, /ternyata sudah tersimpan/);
    assert.equal(await dialog(page).locator('li').count(), 1);
    return 'Backend membalas transaksi lama; frontend memberi tahu, keranjang baru tidak dianggap tersimpan';
  }, { url: API_APP });

  await check(28, 'Balasan hilang, keranjang sama, coba lagi', async (page) => {
    await login(page);
    await tile(page, 'Barang B').click();
    const before = (await calls()).length;
    await stub('/_state', { dropReplies: 99 });
    await save(page);
    await dialog(page).getByRole('alert').waitFor();
    await stub('/_state', { dropReplies: 0 });
    await dialog(page).getByRole('button', { name: 'Coba lagi' }).click();
    await see(page, 'Tersimpan, Rp 12.500');
    const sent = (await calls()).slice(before);
    assert.ok(sent.length >= 2);
    assert.equal(new Set(sent.map((c) => c.idempotency_key)).size, 1);
    return 'Dua pengiriman memakai kunci yang sama; hasil tampil sebagai tersimpan';
  }, { url: API_APP });

  await check(29, 'Sesi habis saat menyimpan', async (page) => {
    await login(page);
    await tile(page, 'Barang C').click();
    await stub('/_state', { revoked: true });
    await save(page);
    await see(page, 'Masuk dulu untuk membuka halaman itu');
    await login(page);
    await see(page, '1 barang · lihat keranjang');
    return 'Kembali ke login dengan pesan; setelah masuk, keranjang masih ada';
  }, { url: API_APP });
}

await browser.close();
results.sort((a, b) => a.no - b.no);
for (const r of results) console.log(`${r.status}\t${r.no}\t${r.name}\t${r.actual}`);
console.log(`${results.filter((r) => r.status === 'Lulus').length}/${results.length} lulus; pageerror: ${errors.length}`);
errors.forEach((e) => console.log(e));
process.exit(results.every((r) => r.status === 'Lulus') && !errors.length ? 0 : 1);
