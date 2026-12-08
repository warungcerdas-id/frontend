// Tiruan backend dengan bentuk yang sama seperti service API.
// Skenario (?mock=...): fail, timeout, offline, loadfail, empty.
import { ApiError } from '../errors.js';
import { mockProducts } from './products.js';

const round = (n) => Math.round(n * 1000) / 1000;

export function createMockApi({ scenario = null, delay = 500, seed = mockProducts } = {}) {
  const products = scenario === 'empty' ? [] : structuredClone(seed);
  const saved = new Map(); // idempotencyKey -> { fingerprint, transaction }
  const summary = { count: 16, total: 413000 };
  let failedOnce = false;
  let sequence = summary.count;

  const wait = () => new Promise((resolve) => setTimeout(resolve, delay));
  const once = (name) => {
    if (scenario !== name || failedOnce) return false;
    failedOnce = true;
    return true;
  };

  return {
    products: {
      async list() {
        await wait();
        if (scenario === 'loadfail' && !failedOnce) {
          failedOnce = true;
          throw new ApiError('NETWORK');
        }
        return structuredClone(products);
      },
    },
    transactions: {
      async summaryToday() {
        await wait();
        return { ...summary };
      },
      async create({ items, allowStockCorrection }, key) {
        await wait();
        if (scenario === 'offline') throw new ApiError('NETWORK');
        if (once('fail')) throw new ApiError('SERVER');

        const fingerprint = JSON.stringify(items);
        const previous = saved.get(key);
        if (previous) {
          if (previous.fingerprint === fingerprint) return previous.transaction;
          throw new ApiError('ALREADY_SAVED', { transaction: previous.transaction });
        }

        if (!items.length) throw new ApiError('VALIDATION');
        const rows = items.map((i) => {
          const product = products.find((p) => p.id === i.productId);
          if (!product || !(i.qty > 0)) throw new ApiError('VALIDATION');
          if (product.price !== i.unitPrice) throw new ApiError('PRICE_CHANGED');
          return { ...i, product };
        });
        const corrections = rows
          .filter((r) => r.qty > r.product.stock)
          .map((r) => ({ productId: r.productId, name: r.product.name, unit: r.product.unit, qty: round(r.qty - r.product.stock) }));
        if (corrections.length && !allowStockCorrection) throw new ApiError('INSUFFICIENT_STOCK', { details: corrections });

        rows.forEach((r) => { r.product.stock = Math.max(0, round(r.product.stock - r.qty)); });
        const lines = rows.map((r) => ({
          productId: r.productId, name: r.product.name, qty: r.qty,
          unitPrice: r.unitPrice, subtotal: Math.round(r.qty * r.unitPrice),
        }));
        const total = lines.reduce((s, l) => s + l.subtotal, 0);
        sequence += 1;
        const transaction = {
          id: `t${sequence}`, number: `SIM-${String(sequence).padStart(4, '0')}`,
          createdAt: new Date().toISOString(), items: lines, total, corrections,
        };
        saved.set(key, { fingerprint, transaction });
        summary.count += 1;
        summary.total += total;

        if (once('timeout')) throw new ApiError('TIMEOUT'); // tersimpan, tapi balasan "hilang"
        return transaction;
      },
    },
  };
}
