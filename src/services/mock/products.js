// DATA SIMULASI, mengikuti angka di mockup. Bukan data Toko Dede.
const item = (id, name, category, unit, price, stock, extra = {}) => ({
  id, name, category, unit, price, stock,
  isWeighed: false, isFavorite: true, lowStockThreshold: 0, isExpired: false, nearExpiry: false,
  ...extra,
});

export const mockProducts = [
  item('air', 'Air mineral 600ml', 'Minuman Kemasan & Botol', 'botol', 4000, 24),
  item('telur', 'Telur', 'Telur & Produk Segar', 'kg', 29000, 12, { isWeighed: true }),
  item('mie', 'Mie instan', 'Mie & Makanan Instan', 'bungkus', 3500, 14, { isExpired: true }),
  item('kopi', 'Kopi sachet', 'Kopi, Teh & Seduhan', 'sachet', 2000, 40),
  item('terigu', 'Terigu', 'Minyak, Gula & Tepung', 'kg', 14000, 4, { isWeighed: true, lowStockThreshold: 5 }),
  item('gula', 'Gula', 'Minyak, Gula & Tepung', 'kg', 17500, 3, { isWeighed: true, lowStockThreshold: 5 }),
  item('minyak', 'Minyak goreng', 'Minyak, Gula & Tepung', 'liter', 19000, 8, { nearExpiry: true }),
  item('teh', 'Teh celup', 'Kopi, Teh & Seduhan', 'kotak', 3500, 10, { nearExpiry: true }),
  item('beras', 'Beras 5 kg', 'Beras & Biji-bijian', 'karung', 72000, 6, { isFavorite: false }),
  item('kecap', 'Kecap manis', 'Bumbu Dapur & Penyedap', 'botol', 9500, 7, { isFavorite: false }),
  item('sabun', 'Sabun mandi', 'Sabun, Sampo & Perawatan Diri', 'pcs', 4500, 15, { isFavorite: false }),
];
