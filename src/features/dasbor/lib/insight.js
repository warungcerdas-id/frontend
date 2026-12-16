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
