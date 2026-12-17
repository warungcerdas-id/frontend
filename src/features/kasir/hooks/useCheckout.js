import { useRef, useState } from 'react';
import { api } from '../../../services/index.js';
import { findShortages, refreshPrices } from '../lib/cart.js';
import { createCheckout } from '../lib/checkout.js';
import { rupiah } from '../lib/format.js';

const messages = {
  NETWORK: 'Gagal menyimpan. Keranjang masih ada. Periksa sinyal, lalu coba lagi.',
  TIMEOUT: 'Server sedang dalam proses pemanasan (cold start) atau sementara sibuk. Keranjang masih ada. Tunggu sebentar, lalu coba lagi.',
  NOT_FOUND: 'Ada barang di keranjang yang sudah tidak ada di katalog. Hapus barang itu, lalu simpan lagi.',
  SERVER: 'Gagal menyimpan. Keranjang masih ada. Coba lagi beberapa saat.',
  UNAUTHORIZED: 'Sesi masuk habis. Masuk lagi, keranjang tetap tersimpan.',
  VALIDATION: 'Ada barang yang tidak bisa disimpan. Periksa jumlahnya, lalu coba lagi.',
  PRICE_CHANGED: 'Harga sudah berubah dan keranjang diperbarui. Periksa total, lalu simpan lagi.',
};

export function useCheckout({ cart, products, reload }) {
  const checkout = useRef(null);
  checkout.current ??= createCheckout(api.transactions);

  const [sheet, setSheet] = useState(null); // 'cart' | 'stock' | 'empty' | null
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const running = useRef(false);

  async function save({ allowStockCorrection = false } = {}) {
    if (running.current) return;
    const { lines } = cart.get();
    if (!lines.length) return setSheet('empty');
    if (!allowStockCorrection && findShortages(lines, products).length) return setSheet('stock');

    running.current = true;
    cart.lock(true);
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const tx = await checkout.current.submit(cart.get(), allowStockCorrection, cart.setKey);
      if (!tx) return;
      cart.clear();
      setSheet(null);
      setSuccess({
        title: `Tersimpan, ${rupiah(tx.total)}`,
        text: tx.hasCorrection ? 'Selisih stok dicatat sebagai koreksi.' : `${tx.items.length} barang. Stok sudah diperbarui.`,
      });
      reload();
    } catch (e) {
      if (e.code === 'INSUFFICIENT_STOCK') {
        if (await reload()) {
          setSheet('stock');
        } else {
          setError('Stok di server kurang, tetapi data terbaru belum bisa dimuat. Periksa sinyal, lalu coba lagi.');
          setSheet('cart');
        }
        return;
      }
      if (e.code === 'NOT_FOUND') reload();
      if (e.code === 'PRICE_CHANGED') {
        const fresh = await reload();
        cart.lock(false);
        if (fresh) cart.update((l) => refreshPrices(l, fresh));
      }
      if (e.code === 'ALREADY_SAVED') {
        cart.setKey(null);
        setError(`Transaksi sebelumnya ternyata sudah tersimpan (${rupiah(e.transaction.total)}). Hapus barang yang sudah dibayar sebelum menyimpan lagi.`);
        reload();
      } else {
        setError(messages[e.code] ?? messages.SERVER);
      }
      setSheet('cart');
    } finally {
      running.current = false;
      cart.lock(false);
      setSaving(false);
    }
  }

  return { sheet, setSheet, saving, error, setError, success, setSuccess, save };
}
