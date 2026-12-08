// DATA SIMULASI, mengikuti angka di mockup. Bukan data Toko Dede.
const item = (id, name, category, unit, price, stock, extra = {}) => ({
  id, name, category, unit, price, stock,
  isWeighed: false, isFavorite: true, lowStockThreshold: 0, expiredQty: 0, nearExpiry: false,
  ...extra,
});

export const mockProducts = [
  item('air', 'Air mineral 600ml', 'Minuman', 'botol', 4000, 24),
  item('telur', 'Telur', 'Sembako', 'kg', 29000, 12, { isWeighed: true }),
  item('mie', 'Mie instan', 'Makanan instan', 'bungkus', 3500, 14, { expiredQty: 2 }),
  item('kopi', 'Kopi sachet', 'Minuman', 'sachet', 2000, 40),
  item('terigu', 'Terigu', 'Sembako', 'kg', 14000, 4, { isWeighed: true, lowStockThreshold: 5 }),
  item('gula', 'Gula', 'Sembako', 'kg', 17500, 3, { isWeighed: true, lowStockThreshold: 5 }),
  item('minyak', 'Minyak goreng', 'Sembako', 'liter', 19000, 8, { nearExpiry: true }),
  item('teh', 'Teh celup', 'Minuman', 'kotak', 3500, 10, { nearExpiry: true }),
  item('beras', 'Beras 5 kg', 'Sembako', 'pak', 72000, 6, { isFavorite: false }),
  item('kecap', 'Kecap manis', 'Bumbu & dapur', 'botol', 9500, 7, { isFavorite: false }),
  item('sabun', 'Sabun mandi', 'Lainnya', 'pcs', 4500, 15, { isFavorite: false }),
];
