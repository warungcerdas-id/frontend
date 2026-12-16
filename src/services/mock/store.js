// Penyimpanan data tiruan yang konsisten: produk, batch, mutasi stok, dan riwayat transaksi.
// DATA SIMULASI. Bukan data Toko Dede.
import { addDays, daysBetween, dayOf, expStatusOf, todayIso } from '../../lib/dates.js';
import { ApiError } from '../errors.js';

const round = (n) => Math.round(n * 100) / 100;

// [produk, jumlah, EXP (hari dari hari ini, null = belum dicatat), masuk berapa hari lalu, harga beli]
const BATCHES = [
  ['air', 24, 200, 5, 3000], ['telur', 12, 60, 2, 26000],
  ['mie', 2, -29, 40, 3000], ['mie', 8, 180, 20, 3000], ['mie', 4, null, 3, 3000],
  ['kopi', 40, null, 10, 1500], ['terigu', 4, 120, 12, 12000], ['gula', 3, 90, 8, 15500],
  ['minyak', 8, 17, 6, 17000], ['teh', 10, 25, 4, 2700], ['beras', 6, 300, 15, 66000],
  ['kecap', 7, 150, 9, 8000], ['sabun', 15, 400, 18, 3500],
];
const HALF_STEP = new Set(['telur']);
const WHOLE_KG = new Set(['terigu', 'gula']);

function lcg(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}
const at = (day, hour, minute) => new Date(`${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+07:00`).toISOString();

export function createStore({ seed, empty = false } = {}) {
  const today = todayIso();
  const products = empty ? [] : structuredClone(seed);
  const batches = [];
  const mutations = []; // terbaru di depan
  const transactions = []; // terbaru di depan
  let batchId = 100;
  let mutationId = 0;
  let productId = 1000;
  let sequence = 0;
  let aiLog = 0;

  const byId = (id) => products.find((p) => String(p.id) === String(id));
  const pushMutation = (m) => { mutationId += 1; mutations.unshift({ id: `m${mutationId}`, createdAt: new Date().toISOString(), ...m }); };

  if (!empty) {
    for (const [pid, quantity, expDays, ago, buyPrice] of BATCHES) {
      if (!byId(pid)) continue;
      batches.push({
        id: (batchId += 1), productId: pid, quantityIn: quantity, remaining: quantity, buyPrice, status: 'active',
        expiredDate: expDays === null ? null : addDays(today, expDays), createdAt: at(addDays(today, -ago), 8, 10),
      });
    }
    seedHistory();
  }

  function seedHistory() {
    const rand = lcg(20261215);
    const pool = products.filter((p) => p.price > 0);
    const pick = (list) => list[Math.floor(rand() * list.length)];
    const qtyFor = (p) => (HALF_STEP.has(p.id) ? pick([0.5, 1, 1.5]) : WHOLE_KG.has(p.id) ? pick([1, 2]) : pick([1, 2, 3]));
    const make = (day, hour, minute) => {
      const chosen = new Set();
      const count = 1 + Math.floor(rand() * 3);
      while (chosen.size < Math.min(count, pool.length)) chosen.add(pick(pool));
      const items = [...chosen].map((p) => {
        const qty = qtyFor(p);
        return { productId: p.id, name: p.name, unit: p.unit, qty, unitPrice: p.price, subtotal: Math.round(p.price * qty) };
      });
      return { createdAt: at(day, hour, minute), items, total: items.reduce((s, i) => s + i.subtotal, 0), hasCorrection: false };
    };

    const list = [];
    // 35 hari ke belakang, 8-22 transaksi per hari.
    for (let back = 35; back >= 1; back -= 1) {
      const day = addDays(today, -back);
      const n = 8 + Math.floor(rand() * 15);
      for (let i = 0; i < n; i += 1) list.push(make(day, 6 + Math.floor(rand() * 15), Math.floor(rand() * 60)));
    }
    // Hari ini: tepat 16 transaksi senilai Rp 413.000 (sama dengan angka di mockup Kasir).
    let todays = [];
    for (let tries = 0; tries < 200; tries += 1) {
      todays = Array.from({ length: 15 }, (_, i) => make(today, 6 + Math.floor(i * 0.9), Math.floor(rand() * 60)));
      const rest = 413000 - todays.reduce((s, t) => s + t.total, 0);
      if (rest >= 9000 && rest <= 70000) break;
    }
    const rest = 413000 - todays.reduce((s, t) => s + t.total, 0);
    const kopi = byId('kopi');
    const mie = byId('mie');
    if (rest >= 9000 && kopi && mie) {
      // 2000a + 3500b = rest. Dalam satuan 500: 4a + 7b = k, selalu bisa untuk k >= 18.
      const k = rest / 500;
      for (let b = 0; b < 4; b += 1) {
        if ((k - 7 * b) % 4 === 0 && k - 7 * b >= 0) {
          const a = (k - 7 * b) / 4;
          const items = [
            ...(a ? [{ productId: kopi.id, name: kopi.name, unit: kopi.unit, qty: a, unitPrice: kopi.price, subtotal: a * kopi.price }] : []),
            ...(b ? [{ productId: mie.id, name: mie.name, unit: mie.unit, qty: b, unitPrice: mie.price, subtotal: b * mie.price }] : []),
          ];
          todays.push({ createdAt: at(today, 10, 42), items, total: rest, hasCorrection: false });
          break;
        }
      }
    }
    todays.forEach((t, i) => { t.number = `SIM-${String(i + 1).padStart(4, '0')}`; });
    sequence = todays.length;
    list.forEach((t, i) => { t.number = `SIM-${dayOf(t.createdAt).replaceAll('-', '')}-${String(i % 99 + 1).padStart(3, '0')}`; });

    const all = [...list, ...todays].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    all.forEach((t, i) => { t.id = `t${i + 1}`; });
    transactions.push(...all.reverse());

    // Jejak mutasi dihitung mundur dari stok sekarang, supaya saldo bisa ditelusuri.
    const running = Object.fromEntries(products.map((p) => [p.id, p.stock]));
    for (const t of transactions) {
      for (const item of [...t.items].reverse()) {
        mutations.push({ id: `s${t.id}-${item.productId}`, productId: item.productId, type: 'SALE', change: -item.qty, stockAfter: round(running[item.productId]), note: t.number, createdAt: t.createdAt });
        running[item.productId] = round(running[item.productId] + item.qty);
      }
    }
    for (const b of batches) {
      mutations.push({ id: `in${b.id}`, productId: b.productId, type: 'IN', change: b.quantityIn, stockAfter: byId(b.productId).stock, note: b.expiredDate ? `Barang masuk (EXP: ${b.expiredDate})` : 'Barang masuk', createdAt: b.createdAt });
    }
    mutations.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  const activeBatches = (id) => batches.filter((b) => String(b.productId) === String(id) && b.status === 'active' && b.remaining > 0);

  function withExp(p) {
    const act = activeBatches(p.id);
    const status = (b) => expStatusOf(b.expiredDate);
    const dated = act.filter((b) => b.expiredDate).sort((a, b) => a.expiredDate.localeCompare(b.expiredDate));
    return {
      ...p,
      isExpired: act.some((b) => status(b) === 'expired'),
      nearExpiry: !act.some((b) => status(b) === 'expired') && act.some((b) => status(b) === 'near_exp'),
      nearestExpDate: dated[0]?.expiredDate ?? null,
    };
  }

  const needProduct = (id) => {
    const p = byId(id);
    if (!p) throw new ApiError('NOT_FOUND');
    return p;
  };

  return {
    today,
    rawProducts: products,
    transactions,
    mutations,
    batches,
    nextSequence: () => { sequence += 1; return sequence; },
    byId,
    pushMutation,

    listProducts: () => products.map(withExp),
    getProduct(id) {
      const p = needProduct(id);
      return { ...withExp(p), batches: activeBatches(id).map((b) => ({ id: b.id, remaining: b.remaining, buyPrice: b.buyPrice, expiredDate: b.expiredDate, expStatus: expStatusOf(b.expiredDate), status: b.status })) };
    },
    createProduct({ name, category, unit, price, minStock = 0, isFavorite = false }) {
      productId += 1;
      const p = { id: `p${productId}`, name: name.trim(), category, unit, price, stock: 0, isWeighed: unit === 'kg', isFavorite, lowStockThreshold: minStock, isExpired: false, nearExpiry: false };
      products.push(p);
      return withExp(p);
    },
    updateProduct(id, patch) {
      const p = needProduct(id);
      if (patch.name !== undefined) p.name = patch.name.trim();
      if (patch.category !== undefined) p.category = patch.category;
      if (patch.unit !== undefined) { p.unit = patch.unit; p.isWeighed = patch.unit === 'kg'; }
      if (patch.price !== undefined) p.price = patch.price;
      if (patch.minStock !== undefined) p.lowStockThreshold = patch.minStock;
      if (patch.isFavorite !== undefined) p.isFavorite = patch.isFavorite;
      return withExp(p);
    },
    removeProduct(id) {
      needProduct(id);
      products.splice(products.findIndex((p) => String(p.id) === String(id)), 1);
    },
    suggestMeta(name, { fail = false } = {}) {
      aiLog += 1;
      const n = name.toLowerCase();
      const rules = [
        [/beras|ramos/, 'Beras & Biji-bijian', 'kg'], [/mie|indomie|sedaap/, 'Mie & Makanan Instan', 'pcs'],
        [/sabun|sampo|pasta gigi/, 'Sabun, Sampo & Perawatan Diri', 'pcs'], [/kopi|teh|susu bubuk/, 'Kopi, Teh & Seduhan', 'renteng'],
        [/minyak|gula|terigu|tepung/, 'Minyak, Gula & Tepung', 'kg'], [/air|aqua|botol/, 'Minuman Kemasan & Botol', 'botol'],
      ];
      const hit = fail ? null : rules.find(([re]) => re.test(n));
      if (!hit) return { logId: aiLog, category: null, unit: null, confidence: 0, fallback: true };
      return { logId: aiLog, category: hit[1], unit: hit[2], confidence: 0.87, fallback: false };
    },

    listBatches({ expDays = 30, productId: pid } = {}) {
      return batches
        .filter((b) => b.status === 'active' && b.remaining > 0 && byId(b.productId) && (!pid || String(b.productId) === String(pid)))
        .sort((a, b) => (a.expiredDate ?? '9999').localeCompare(b.expiredDate ?? '9999') || a.id - b.id)
        .map((b) => ({
          id: b.id, productId: b.productId, productName: byId(b.productId).name, unit: byId(b.productId).unit, remaining: b.remaining,
          expiredDate: b.expiredDate, daysUntilExp: b.expiredDate ? daysBetween(today, b.expiredDate) : null, expStatus: expStatusOf(b.expiredDate, expDays),
        }));
    },
    createBatch({ productId: pid, quantity, buyPrice = 0, expiredDate = null }) {
      const p = needProduct(pid);
      if (!(quantity > 0)) throw new ApiError('VALIDATION', { message: 'Jumlah harus lebih dari 0' });
      if (buyPrice < 0) throw new ApiError('VALIDATION', { message: 'Harga beli tidak boleh minus' });
      batchId += 1;
      batches.push({ id: batchId, productId: p.id, quantityIn: quantity, remaining: quantity, buyPrice, expiredDate, status: 'active', createdAt: new Date().toISOString() });
      p.stock = round(p.stock + quantity);
      pushMutation({ productId: p.id, type: 'IN', change: quantity, stockAfter: p.stock, note: expiredDate ? `Barang masuk (EXP: ${expiredDate})` : 'Barang masuk' });
      return { id: batchId, productId: p.id, quantity, expiredDate, expStatus: expStatusOf(expiredDate) };
    },
    dispose(id, { action, quantity, notes }) {
      const b = batches.find((x) => x.id === id);
      if (!b) throw new ApiError('NOT_FOUND');
      if (b.status !== 'active' || quantity > b.remaining) throw new ApiError('VALIDATION', { message: `Jumlah melebihi sisa stok pada batch ini (sisa: ${b.remaining})` });
      const p = byId(b.productId);
      b.remaining = round(b.remaining - quantity);
      if (b.remaining === 0) b.status = 'disposed';
      p.stock = round(p.stock - quantity);
      pushMutation({ productId: p.id, type: action, change: -quantity, stockAfter: p.stock, note: notes || (action === 'RETURN' ? 'Diretur ke sales' : 'Dipisahkan dari rak (EXP)') });
      return { remaining: b.remaining, status: b.status, stockAfter: p.stock };
    },
    setExpiry(id, date) {
      const b = batches.find((x) => x.id === id);
      if (!b) throw new ApiError('NOT_FOUND');
      b.expiredDate = date;
    },
    adjust({ productId: pid, counted, reason, note }) {
      const p = needProduct(pid);
      if (!(counted >= 0)) throw new ApiError('VALIDATION', { message: 'Jumlah tidak boleh minus' });
      const change = round(counted - p.stock);
      let left = -change;
      for (const b of activeBatches(pid).sort((a, c) => (a.expiredDate ?? '9999').localeCompare(c.expiredDate ?? '9999'))) {
        if (left <= 0) break;
        const take = Math.min(left, b.remaining);
        b.remaining = round(b.remaining - take);
        if (b.remaining === 0) b.status = 'disposed';
        left = round(left - take);
      }
      p.stock = round(counted);
      pushMutation({ productId: p.id, type: 'CORRECTION', change, stockAfter: p.stock, note: `Disesuaikan, ${reason}${note ? `: ${note}` : ''}` });
      return { change, stockAfter: p.stock };
    },
  };
}
