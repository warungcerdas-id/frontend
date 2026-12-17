import test from 'node:test';
import assert from 'node:assert/strict';
import { createHttp } from '../src/services/http.js';
import { createApiTransactionService } from '../src/services/transactionService.js';
import { createApiProductService } from '../src/services/productService.js';
import { createApiAuthService } from '../src/services/authService.js';
import { AI_NOT_SET, createApiScanService } from '../src/services/scanService.js';
import { ApiError } from '../src/services/errors.js';
import { createMockApi } from '../src/services/mock/mockApi.js';
import { createCheckout } from '../src/features/kasir/lib/checkout.js';
import { addQty } from '../src/features/kasir/lib/cart.js';

const mock = (scenario) => createMockApi({ scenario, delay: 5 });
async function cartOf(api, id, qty) {
  const product = (await api.products.list()).find((p) => p.id === id);
  return { lines: addQty([], product, qty), key: null };
}
const stockOf = async (api, id) => (await api.products.list()).find((p) => p.id === id).stock;

test('simpan mengurangi stok di service dan menambah ringkasan', async () => {
  const api = mock();
  const before = await api.transactions.summaryToday();
  const checkout = createCheckout(api.transactions);
  const tx = await checkout.submit(await cartOf(api, 'kopi', 3), false, () => {});
  assert.equal(tx.total, 6000);
  assert.equal(await stockOf(api, 'kopi'), 37);
  assert.equal((await api.transactions.summaryToday()).count, before.count + 1);
});

test('dua ketukan beruntun hanya satu transaksi', async () => {
  const api = mock();
  const checkout = createCheckout(api.transactions);
  const cart = await cartOf(api, 'kopi', 1);
  const [a, b] = await Promise.all([checkout.submit(cart, false, () => {}), checkout.submit(cart, false, () => {})]);
  assert.ok(a);
  assert.equal(b, null);
  assert.equal(await stockOf(api, 'kopi'), 39);
});

test('balasan hilang lalu coba lagi: tidak tercatat dua kali', async () => {
  const api = mock('timeout');
  const checkout = createCheckout(api.transactions);
  let cart = await cartOf(api, 'kopi', 2);
  const keep = (key) => { cart = { ...cart, key }; };
  await assert.rejects(checkout.submit(cart, false, keep), { code: 'TIMEOUT' });
  await checkout.submit(cart, false, keep);
  assert.equal(await stockOf(api, 'kopi'), 38);
});

test('balasan hilang, keranjang diubah: diberi tahu sudah tersimpan', async () => {
  const api = mock('timeout');
  const checkout = createCheckout(api.transactions);
  let cart = await cartOf(api, 'kopi', 2);
  const keep = (key) => { cart = { ...cart, key }; };
  await assert.rejects(checkout.submit(cart, false, keep));
  cart = { ...cart, lines: [{ ...cart.lines[0], qty: 5 }] };
  await assert.rejects(checkout.submit(cart, false, keep), (e) => e.code === 'ALREADY_SAVED' && e.transaction.total === 4000);
  assert.equal(await stockOf(api, 'kopi'), 38);
});

test('stok kurang ditolak; dengan koreksi tersimpan dan selisih dicatat', async () => {
  const api = mock();
  const checkout = createCheckout(api.transactions);
  const cart = await cartOf(api, 'terigu', 5);
  await assert.rejects(checkout.submit(cart, false, () => {}), { code: 'INSUFFICIENT_STOCK' });
  assert.equal(await stockOf(api, 'terigu'), 4);
  const tx = await checkout.submit(cart, true, () => {});
  assert.equal(tx.hasCorrection, true);
  assert.equal(await stockOf(api, 'terigu'), -1); // sama seperti backend: stok bisa minus pada koreksi
});

const envelope = (data, message = 'ok') => ({ success: true, message, data });
const reply = (http, status, body) => {
  http.defaults.adapter = async (config) => {
    const response = { data: body, status, statusText: '', headers: {}, config };
    if (status >= 400) throw Object.assign(new Error('x'), { config, response });
    return response;
  };
};
const fail = (http, code) => {
  http.defaults.adapter = async (config) => { throw Object.assign(new Error('x'), { config, code }); };
};
const backendTx = (items, total) => ({
  id: 102, invoice_code: 'TRX-20261212-001', total_amount: total, has_stock_correction: false,
  created_at: '2026-12-12T03:00:00Z',
  items: items.map(([product_id, quantity, unit_price]) => ({
    product_id, product_name: `P${product_id}`, unit: 'pcs', quantity, unit_price, subtotal: quantity * unit_price,
  })),
});

test('produk: snake_case backend dipetakan ke bentuk frontend', async () => {
  const http = createHttp('http://x/api/v1');
  reply(http, 200, envelope([
    { id: 1, name: 'Telur Ayam Negeri', category: 'Telur & Produk Segar', unit: 'kg', sell_price: '28000.00',
      stock: '12.50', min_stock: '5.00', is_favorite: true, nearest_exp_date: '2026-12-20', nearest_exp_status: 'near_exp' },
    { id: 2, name: 'Kopi', category: 'Kopi, Teh & Seduhan', unit: 'renteng', sell_price: 15000,
      stock: 0, min_stock: 3, is_favorite: false, nearest_exp_date: null, nearest_exp_status: 'expired' },
  ]));
  const [telur, kopi] = await createApiProductService(http).list();
  assert.deepEqual(telur, {
    id: 1, name: 'Telur Ayam Negeri', category: 'Telur & Produk Segar', unit: 'kg', price: 28000, stock: 12.5,
    isWeighed: true, isFavorite: true, lowStockThreshold: 5, isExpired: false, nearExpiry: true, nearestExpDate: "2026-12-20",
  });
  assert.equal(kopi.isWeighed, false);
  assert.equal(kopi.isExpired, true);
});

test('transaksi: body sesuai kontrak (idempotency_key di body, tanpa harga) dan hasil dipetakan', async () => {
  let seen;
  const http = createHttp('http://x/api/v1');
  http.defaults.adapter = async (config) => {
    seen = config;
    return { data: envelope(backendTx([[1, 2, 28000], [4, 3, 15000]], 101000)), status: 201, statusText: '', headers: {}, config };
  };
  const tx = await createApiTransactionService(http).create({
    items: [{ productId: 1, qty: 2, unitPrice: 28000 }, { productId: 4, qty: 3, unitPrice: 15000 }],
    allowStockCorrection: false,
  }, 'key-12345678');
  const body = JSON.parse(seen.data);
  assert.equal(seen.url, '/transactions');
  assert.equal(seen.headers['Idempotency-Key'], undefined);
  assert.deepEqual(body, {
    idempotency_key: 'key-12345678', allow_negative_stock: false,
    items: [{ product_id: 1, quantity: 2 }, { product_id: 4, quantity: 3 }],
  });
  assert.equal(tx.number, 'TRX-20261212-001');
  assert.equal(tx.total, 101000);
  assert.equal(tx.items[0].qty, 2);
});

test('transaksi: kunci sama tetapi isi keranjang berbeda dikenali, bukan dianggap berhasil', async () => {
  const http = createHttp('http://x/api/v1');
  reply(http, 200, envelope(backendTx([[1, 2, 28000]], 56000), 'Transaksi sudah tercatat sebelumnya'));
  await assert.rejects(
    createApiTransactionService(http).create({ items: [{ productId: 1, qty: 3, unitPrice: 28000 }], allowStockCorrection: false }, 'key-12345678'),
    (e) => e.code === 'ALREADY_SAVED' && e.transaction.total === 56000,
  );
});

test('transaksi: kunci sama dan isi sama (balasan hilang lalu coba lagi) dianggap berhasil', async () => {
  const http = createHttp('http://x/api/v1');
  reply(http, 200, envelope(backendTx([[1, 2, 28000]], 56000)));
  const tx = await createApiTransactionService(http).create({
    items: [{ productId: 1, qty: 1, unitPrice: 28000 }, { productId: 1, qty: 1, unitPrice: 28000 }], allowStockCorrection: false,
  }, 'key-12345678');
  assert.equal(tx.total, 56000);
});

test('ringkasan hari ini dari /recap/summary', async () => {
  let seen;
  const http = createHttp('http://x/api/v1');
  http.defaults.adapter = async (config) => {
    seen = config;
    return { data: envelope({ sales_summary: { total_revenue: 850000, total_transactions: 24, total_items_sold: 68 } }), status: 200, statusText: '', headers: {}, config };
  };
  const summary = await createApiTransactionService(http).summaryToday();
  assert.equal(seen.url, '/recap/summary');
  assert.match(seen.params.date_from, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(seen.params.date_from, seen.params.date_to);
  assert.deepEqual(summary, { count: 24, total: 850000 });
});

test('error backend dipetakan ke kode frontend', async () => {
  const http = createHttp('http://x/api/v1');
  const api = createApiTransactionService(http);
  const call = () => api.create({ items: [{ productId: 1, qty: 1, unitPrice: 1 }], allowStockCorrection: false }, 'key-12345678');
  for (const [status, body, expected] of [
    [401, { success: false, error_code: 'INVALID_TOKEN', message: 'x' }, 'UNAUTHORIZED'],
    [404, { success: false, error_code: 'NOT_FOUND', message: 'x' }, 'NOT_FOUND'],
    [400, { success: false, error_code: 'VALIDATION_ERROR', message: 'x', errors: [] }, 'VALIDATION'],
    [500, { success: false, error_code: 'INTERNAL_SERVER_ERROR', message: 'x' }, 'SERVER'],
    [502, null, 'TIMEOUT'],
    [503, null, 'TIMEOUT'],
    [504, { success: false, error_code: 'SERVER_TIMEOUT', retry_after_minutes: 15 }, 'TIMEOUT'],
  ]) {
    reply(http, status, body);
    await assert.rejects(call(), { code: expected }, `HTTP ${status}`);
  }
  fail(http, 'ECONNABORTED');
  await assert.rejects(call(), { code: 'TIMEOUT' });
  fail(http, 'ERR_NETWORK');
  await assert.rejects(call(), { code: 'NETWORK' });

  reply(http, 409, { success: false, error_code: 'INSUFFICIENT_STOCK', message: 'x',
    data: { insufficient_items: [{ product_id: 1, product_name: 'Telur', recorded_stock: 1, requested_qty: 2 }] } });
  await assert.rejects(call(), (e) => e.code === 'INSUFFICIENT_STOCK' && e.details[0].recorded_stock === 1);
});

test('401 saat login tidak memicu logout otomatis; 401 lain memicu', async () => {
  const events = [];
  globalThis.dispatchEvent = (e) => events.push(e.type);
  const http = createHttp('http://x/api/v1');
  reply(http, 401, { success: false, error_code: 'UNAUTHORIZED', message: 'Username atau password salah' });
  await assert.rejects(http.post('/auth/login', {}), { code: 'UNAUTHORIZED' });
  assert.deepEqual(events, []);
  await assert.rejects(http.get('/products'), { code: 'UNAUTHORIZED' });
  assert.deepEqual(events, ['wc:unauthorized']);
  delete globalThis.dispatchEvent;
});

test('wake: retries /health once after a timeout (Render cold start measured at ~38 s)', async () => {
  const calls = [];
  const fakeHttp = (failures) => ({
    get: async (url, config) => {
      calls.push({ url, timeout: config.timeout });
      if (calls.length <= failures) throw new ApiError('TIMEOUT');
      return { data: { success: true } };
    },
  });
  await createApiAuthService(fakeHttp(1)).wake();
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.url === '/health' && c.timeout === 30000));

  calls.length = 0;
  await assert.rejects(createApiAuthService(fakeHttp(5)).wake(), { code: 'TIMEOUT' });
  assert.equal(calls.length, 2);
});

test('wake: one shared /health, other requests wait for it before their own timeout starts', async () => {
  const http = createHttp('http://x/api/v1');
  const log = [];
  let wakeUp;
  http.defaults.adapter = async (config) => {
    log.push(`start ${config.url}`);
    if (config.url === '/health') await new Promise((resolve) => { wakeUp = resolve; });
    log.push(`end ${config.url}`);
    return { data: envelope({ id: 1 }), status: 200, statusText: '', headers: {}, config };
  };
  const auth = createApiAuthService(http);
  const waking = auth.wake();
  assert.equal(auth.wake(), waking);
  const me = auth.me();
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.deepEqual(log, ['start /health']);
  wakeUp();
  await Promise.all([waking, me]);
  assert.deepEqual(log, ['start /health', 'end /health', 'start /auth/me', 'end /auth/me']);
});

test('scan: no AI base URL means a clear error, never a guessed address', async () => {
  const original = console.error; console.error = () => {};
  try {
    const scan = createApiScanService(undefined);
    await scan.wake();
    await assert.rejects(scan.detect(new Blob([''], { type: 'image/jpeg' })), (err) => err.code === 'VALIDATION' && err.message === AI_NOT_SET);
  } finally { console.error = original; }
});
