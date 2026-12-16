const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

export const num = (n) => number.format(n);
export const rupiah = (n) => `Rp ${number.format(Math.round(n))}`;
export const qtyText = (qty, item) => (item.isWeighed ? `${num(qty)} ${item.unit}` : num(qty));
export const qtyUnit = (qty, unit) => `${num(qty)} ${unit}`;

export const dateText = (date = new Date()) =>
  new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(date);
