import { ApiError } from './errors.js';

const toRow = (b) => ({
  id: b.id,
  productId: b.product_id,
  productName: b.product_name,
  unit: b.unit,
  remaining: Number(b.remaining_qty),
  expiredDate: b.expired_date ?? null,
  daysUntilExp: b.days_until_exp ?? null,
  expStatus: b.exp_status,
});

export const createApiBatchService = (http) => ({
  async list({ expDays = 30, productId } = {}) {
    const { data } = await http.get('/batches', { params: { exp_days: expDays, product_id: productId } });
    if (!Array.isArray(data?.data)) throw new ApiError('SERVER');
    return data.data.map(toRow);
  },
  async create({ productId, quantity, buyPrice, expiredDate }) {
    const { data } = await http.post('/batches', {
      product_id: productId, quantity, buy_price: buyPrice, expired_date: expiredDate ?? null,
    });
    const b = data?.data;
    if (!b) throw new ApiError('SERVER');
    return { id: b.id, productId: b.product_id, quantity: Number(b.quantity_in), expiredDate: b.expired_date ?? null, expStatus: b.exp_status };
  },
  async dispose(batchId, { action, quantity, notes }) {
    const { data } = await http.patch(`/batches/${batchId}/dispose`, { action, quantity, notes: notes || undefined });
    const d = data?.data;
    if (!d) throw new ApiError('SERVER');
    return { remaining: Number(d.remaining_qty), status: d.status, stockAfter: Number(d.product_stock_after) };
  },
  // Backend belum punya endpoint untuk mengisi atau memperbaiki tanggal EXP batch yang sudah tercatat.
  async setExpiry() {
    throw new ApiError('NOT_SUPPORTED');
  },
});

// Penyesuaian stok hasil cek fisik. Backend belum punya endpoint-nya (lihat docs/catatan-integrasi-backend.md).
export const createApiStockService = () => ({
  async adjust() {
    throw new ApiError('NOT_SUPPORTED');
  },
});
