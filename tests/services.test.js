import test from 'node:test';
import assert from 'node:assert/strict';
import { createHttp } from '../src/services/http.js';
import { createApiTransactionService } from '../src/services/transactionService.js';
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
  assert.deepEqual(tx.corrections, [{ productId: 'terigu', name: 'Terigu', unit: 'kg', qty: 1 }]);
  assert.equal(await stockOf(api, 'terigu'), 0);
});

test('Axios: header idempotensi, body, dan pemetaan error', async () => {
  let seen;
  const http = createHttp('http://x/api/v1');
  const api = createApiTransactionService(http);
  http.defaults.adapter = async (config) => {
    seen = config;
    return { data: { id: 't1' }, status: 201, statusText: 'Created', headers: {}, config };
  };
  await api.create({ items: [{ productId: 'a', qty: 1, unitPrice: 5 }], allowStockCorrection: false }, 'key-1');
  assert.equal(seen.url, '/transactions');
  assert.equal(seen.headers['Idempotency-Key'], 'key-1');
  assert.equal(JSON.parse(seen.data).items[0].productId, 'a');

  const failWith = (status, data, code) => {
    http.defaults.adapter = async (config) => {
      throw Object.assign(new Error('x'), { config, code, response: status ? { status, data } : undefined });
    };
  };
  for (const [status, data, code, expected] of [
    [401, {}, undefined, 'UNAUTHORIZED'],
    [409, { code: 'INSUFFICIENT_STOCK' }, undefined, 'INSUFFICIENT_STOCK'],
    [422, {}, undefined, 'VALIDATION'],
    [500, {}, undefined, 'SERVER'],
    [0, null, 'ECONNABORTED', 'TIMEOUT'],
    [0, null, 'ERR_NETWORK', 'NETWORK'],
  ]) {
    failWith(status, data, code);
    await assert.rejects(api.create({ items: [] }, 'k'), { code: expected });
  }
});
