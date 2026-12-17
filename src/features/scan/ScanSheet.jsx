import { useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { ListGroup, Row, StatusChip } from '../../components/ui/Bits.jsx';
import { Notice } from '../../components/ui/Form.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import { num } from '../../lib/format.js';
import { errorText } from '../../lib/messages.js';
import { api } from '../../services/index.js';
import { findProduct } from '../../services/scanService.js';
import { getScanLinks } from '../../services/settings.js';

/**
 * Hitung barang dari satu foto. Hasilnya hanya saran: pengguna memeriksa dan mengubah dulu sebelum dipakai.
 * mode "pick": ketuk satu barang untuk dipakai. mode "all": pakai semua yang cocok sekaligus.
 */
export default function ScanSheet({ products, mode, onUse, onClose }) {
  const input = useRef(null);
  const [state, setState] = useState({ status: 'idle' }); // idle | reading | done | error

  // Bangunkan layanan yang tidur (bisa 20-30 detik) selagi pengguna memilih foto.
  useEffect(() => { api.scan.wake(); }, []);

  async function read(file) {
    if (!file) return;
    setState({ status: 'reading', name: file.name });
    try {
      const result = await api.scan.detect(file);
      const links = getScanLinks(); // links the owner made on the AI tab
      const items = result.items.map((i) => ({ ...i, product: findProduct(i, products, links) }));
      setState({ status: 'done', items, image: result.image });
    } catch (err) {
      setState({ status: 'error', message: errorText(err, 'Foto belum bisa dibaca. Coba lagi, atau isi manual.') });
    }
  }

  const matched = state.status === 'done' ? state.items.filter((i) => i.product) : [];

  return (
    <Sheet label="Hitung dari foto" onClose={onClose} locked={state.status === 'reading'}>
      <h2 className="text-[17px] font-semibold">Hitung dari foto</h2>
      <p className="mt-1 mb-3 text-[13px] text-ink-2">Foto barang di rak atau di meja. Hasilnya saran, periksa dulu sebelum dipakai.</p>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { read(e.target.files?.[0]); e.target.value = ''; }} />

      {state.status === 'idle' && (
        <div className="space-y-2">
          <Button onClick={() => input.current.click()}>Ambil atau pilih foto</Button>
          <Button variant="outline" onClick={onClose}>Batal</Button>
        </div>
      )}
      {state.status === 'reading' && (
        <div className="space-y-2">
          <p role="status" className="text-[13px] text-ink-2">Membaca foto… Pertama kali bisa sampai 30 detik.</p>
          <Button busy busyLabel="Membaca…" disabled>Membaca</Button>
        </div>
      )}
      {state.status === 'error' && (
        <div className="space-y-2">
          <Notice tone="danger">{state.message}</Notice>
          <Button onClick={() => input.current.click()}>Coba foto lagi</Button>
          <Button variant="outline" onClick={onClose}>Isi manual</Button>
        </div>
      )}
      {state.status === 'done' && (
        <div className="space-y-3">
          {state.image && <img src={state.image} alt="Foto dengan kotak deteksi" className="max-h-56 w-full rounded-xl object-contain" />}
          {!state.items.length ? (
            <Notice tone="warn">Produk tidak terdeteksi. Coba foto ulang dengan pencahayaan lebih jelas, atau isi manual.</Notice>
          ) : (
            <ListGroup label="Hasil foto">
              {state.items.map((i) => (
                <Row key={i.sku} title={i.name} sub={i.product ? `Cocok dengan ${i.product.name}` : 'Belum terhubung. Hubungkan lewat menu AI.'}
                  right={num(i.amount)} chip={i.product ? null : <StatusChip tone="warn">Belum cocok</StatusChip>}
                  onClick={mode === 'pick' && i.product ? () => onUse([i]) : undefined} />
              ))}
            </ListGroup>
          )}
          {mode === 'all' && matched.length > 0 && <Button onClick={() => onUse(matched)}>Isi {matched.length} barang dari foto</Button>}
          {mode === 'pick' && matched.length > 0 && <p className="text-xs text-ink-3">Ketuk satu barang untuk mencatat stok masuknya.</p>}
          <Button variant="outline" onClick={() => input.current.click()}>Foto lain</Button>
          <Button variant="outline" onClick={onClose}>Tutup</Button>
        </div>
      )}
    </Sheet>
  );
}
