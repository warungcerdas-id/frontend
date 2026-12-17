import { addDays, startOfMonth } from '../../../lib/dates.js';

export const PERIODS = [
  { id: 'today', label: 'Hari ini' },
  { id: '7d', label: '7 hari' },
  { id: '30d', label: '30 hari' },
  { id: 'month', label: 'Bulan ini' },
];

export function periodRange(period, today) {
  if (period === 'today') return { from: today, to: today };
  if (period === '30d') return { from: addDays(today, -29), to: today };
  if (period === 'month') return { from: startOfMonth(today), to: today };
  return { from: addDays(today, -6), to: today };
}

export const OTHER = 'Lainnya';

/** Baris penjualan: { date, product, qty, total, category }. */
export const filterSales = (rows, { from, to, category }) =>
  rows.filter((r) => r.date >= from && r.date <= to && (!category || (r.category || OTHER) === category));

export const totalOf = (rows) => rows.reduce((s, r) => s + r.total, 0);

export function byCategory(rows) {
  const sums = new Map();
  for (const r of rows) sums.set(r.category || OTHER, (sums.get(r.category || OTHER) ?? 0) + r.total);
  return [...sums].map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total);
}

/** Total per hari untuk grafik batang, hari tanpa penjualan tetap muncul dengan 0. */
export function perDay(rows, from, to) {
  const sums = new Map();
  for (const r of rows) sums.set(r.date, (sums.get(r.date) ?? 0) + r.total);
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push({ date: d, total: sums.get(d) ?? 0 });
  return days;
}

export const FORECAST_DAYS = 14;

/**
 * Rough days-until-empty per product: stock / average sold per day over the last FORECAST_DAYS days.
 * Plain arithmetic on the shop's own sales, not AI. Rows need productId and qty.
 * Only products that sold in the window and still have stock; soonest first.
 */
export function stockoutForecast(rows, products, today, { days = FORECAST_DAYS, limit = 5 } = {}) {
  const from = addDays(today, -(days - 1));
  const sold = new Map();
  for (const r of rows) {
    if (r.productId == null || r.date < from || r.date > today) continue;
    const id = String(r.productId);
    sold.set(id, (sold.get(id) ?? 0) + r.qty);
  }
  return products
    .filter((p) => sold.get(String(p.id)) > 0 && p.stock > 0)
    .map((p) => {
      const perDay = sold.get(String(p.id)) / days;
      return { id: p.id, name: p.name, unit: p.unit, stock: p.stock, perDay, daysLeft: p.stock / perDay };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft)
    .slice(0, limit);
}
