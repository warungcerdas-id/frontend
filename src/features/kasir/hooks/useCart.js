import { useCallback, useMemo, useRef, useState } from 'react';

const STORAGE_KEY = 'wc_cart';
const EMPTY = { lines: [], key: null };

function load() {
  try {
    const cart = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const valid = Array.isArray(cart?.lines) && cart.lines.every((l) => l.productId && l.qty > 0 && l.unitPrice >= 0);
    return valid ? cart : EMPTY;
  } catch {
    return EMPTY;
  }
}

// Keranjang disimpan di perangkat agar tidak hilang saat gagal simpan atau halaman dimuat ulang.
export function useCart() {
  const [cart, setCart] = useState(load);
  const current = useRef(cart);
  const locked = useRef(false);

  const commit = useCallback((next) => {
    current.current = next;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* penyimpanan penuh atau diblokir */ }
    setCart(next);
  }, []);

  const actions = useMemo(() => ({
    get: () => current.current,
    /** Ubah baris. Diabaikan selama transaksi sedang dikirim. */
    update(change) {
      if (locked.current) return;
      const lines = change(current.current.lines);
      commit({ lines, key: lines.length ? current.current.key : null });
    },
    setKey: (key) => commit({ ...current.current, key }),
    clear: () => commit(EMPTY),
    lock: (value) => { locked.current = value; },
  }), [commit]);

  return { ...cart, ...actions };
}
