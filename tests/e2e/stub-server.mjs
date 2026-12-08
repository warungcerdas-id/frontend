// Server HTTP tiruan sesuai USULAN kontrak API. Bukan backend tim.
import { createServer } from 'node:http';
import { createMockApi } from '../../src/services/mock/mockApi.js';

const item = (id, name, price) => ({
  id, name, price, category: 'Sembako', unit: 'pcs', stock: 20, isWeighed: false,
  isFavorite: true, lowStockThreshold: 0, expiredQty: 0, nearExpiry: false,
});
const api = createMockApi({ delay: 200, seed: [item('a', 'Barang A', 5000), item('b', 'Barang B', 12500), item('c', 'Barang C', 3000)] });
const log = [];
const status = { VALIDATION: 422, SERVER: 500 };

createServer(async (req, res) => {
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', 'content-type, idempotency-key, authorization');
  const send = (code, body) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (req.method === 'OPTIONS') return send(204, null);
  const path = new URL(req.url, 'http://x').pathname.replace('/api/v1', '');
  try {
    if (path === '/products') return send(200, await api.products.list());
    if (path === '/transactions/summary') return send(200, await api.transactions.summaryToday());
    if (path === '/_log') return send(200, log);
    if (path === '/transactions' && req.method === 'POST') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      const tx = await api.transactions.create(JSON.parse(raw), req.headers['idempotency-key']);
      log.push({ key: req.headers['idempotency-key'], body: JSON.parse(raw), response: tx });
      return send(201, tx);
    }
    send(404, {});
  } catch (e) {
    send(status[e.code] ?? 409, { code: e.code, details: e.details, transaction: e.transaction });
  }
}).listen(Number(process.env.PORT ?? 4100));
