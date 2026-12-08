// Pembaca "telur 2 kg, kopi 3". Berbasis aturan, bukan AI.
// Koma di antara dua angka adalah desimal, bukan pemisah barang.
const SEPARATOR = /,(?!\d)|(?<!\d),|;/;
const WITH_QTY = /^(.*?\S)\s+(\d+(?:[.,]\d+)?)\s*(kg|gram|gr|g|liter|l|pcs|bungkus|botol|sachet|kotak|pak)?$/i;

const segments = (text) => text.split(SEPARATOR).map((s) => s.trim()).filter(Boolean);

export const isQuickInput = (text) => {
  const parts = segments(text);
  return parts.length > 1 || parts.some((s) => WITH_QTY.test(s));
};

function matches(term, products) {
  const t = term.toLowerCase();
  const exact = products.filter((p) => p.name.toLowerCase() === t);
  if (exact.length) return exact;
  return products.filter((p) => ` ${p.name.toLowerCase()}`.includes(` ${t}`));
}

function convert(qty, unit, product) {
  if (!unit) return qty;
  const u = unit.toLowerCase();
  if (['g', 'gr', 'gram'].includes(u)) return product.unit === 'kg' ? qty / 1000 : null;
  return (u === 'l' ? 'liter' : u) === product.unit ? qty : null;
}

export function parseQuickInput(text, products) {
  return segments(text).map((raw) => {
    const m = raw.match(WITH_QTY);
    const term = m ? m[1] : raw;
    const found = matches(term, products);
    if (found.length === 0) return { raw, term, problem: 'unknown' };
    if (found.length > 1) return { raw, term, problem: 'ambiguous' };
    const product = found[0];
    const qty = m ? convert(Number(m[2].replace(',', '.')), m[3], product) : 1;
    const ok = qty !== null && qty > 0 && (product.isWeighed || Number.isInteger(qty));
    return ok ? { raw, term, product, qty: Math.round(qty * 1000) / 1000 } : { raw, term, problem: 'invalid' };
  });
}
