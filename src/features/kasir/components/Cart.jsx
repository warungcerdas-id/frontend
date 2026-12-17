import { useRef, useState } from 'react';
import Button from '../../../components/ui/Button.jsx';
import { AlertIcon } from '../../../components/ui/icons.jsx';
import Sheet from '../../../components/ui/Sheet.jsx';
import { cartTotal, subtotal } from '../lib/cart.js';
import { num, qtyText, rupiah } from '../lib/format.js';
import Stepper from './Stepper.jsx';

export function CartBar({ lines, saving, onOpen, onSave }) {
  return (
    <div className="flex animate-rise items-center justify-between gap-3 rounded-[18px] bg-ink p-2 pl-4 text-white shadow-float">
      <button type="button" onClick={onOpen} disabled={saving} className="flex-1 text-left">
        <span className="block text-xs text-white/75">{lines.length} barang · lihat keranjang</span>
        <span className="block text-xl font-semibold">{rupiah(cartTotal(lines))}</span>
      </button>
      <button type="button" onClick={onSave} disabled={saving}
        className={`min-h-12 rounded-xl px-5 text-[15px] font-semibold text-ink ${saving ? 'bg-sunken' : 'bg-kunyit active:bg-kunyit-press'}`}>
        {saving ? 'Menyimpan...' : 'Simpan'}
      </button>
    </div>
  );
}

function CartLine({ line, saving, onQty }) {
  const [showDelete, setShowDelete] = useState(false);
  const start = useRef(null);
  const swipe = (e) => {
    const dx = e.clientX - (start.current ?? e.clientX);
    if (Math.abs(dx) > 48) setShowDelete(dx < 0);
  };
  return (
    <li className="flex touch-pan-y items-center gap-2 border-b border-hairline py-2.5"
      onPointerDown={(e) => { start.current = e.clientX; }} onPointerUp={swipe}>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">{line.name}</p>
        <p className="text-xs text-ink-3">{qtyText(line.qty, line)} × {rupiah(line.unitPrice)}</p>
      </div>
      {!saving && !showDelete && <Stepper item={line} onChange={onQty} />}
      <p className="min-w-18 text-right text-[13px] font-semibold">{rupiah(subtotal(line))}</p>
      {!saving && showDelete && (
        <button type="button" onClick={() => onQty(0)} className="min-h-10 rounded-[10px] bg-danger-bg px-3 text-[13px] font-semibold text-danger">Hapus</button>
      )}
    </li>
  );
}

const Total = ({ lines }) => (
  <div className="flex items-baseline justify-between py-3">
    <span className="text-[13px] font-medium text-ink-2">Total</span>
    <span className="text-2xl font-semibold">{rupiah(cartTotal(lines))}</span>
  </div>
);

export function CartSheet({ lines, saving, error, onQty, onSave, onClose }) {
  return (
    <Sheet label="Keranjang" onClose={onClose} locked={saving}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">Keranjang</h2>
        <span className="text-xs text-ink-3">{lines.length} barang</span>
      </div>
      {error && (
        <p role="alert" className="mt-3 flex animate-shake gap-2 rounded-xl bg-danger-bg p-3 text-[13px] text-danger">
          <AlertIcon className="size-5 shrink-0" />{error}
        </p>
      )}
      <ul className="mt-1">
        {lines.map((l) => <CartLine key={l.productId} line={l} saving={saving} onQty={(q) => onQty(l.productId, q)} />)}
      </ul>
      <Total lines={lines} />
      <Button busy={saving} onClick={onSave}>{error ? 'Coba lagi' : 'Simpan transaksi'}</Button>
    </Sheet>
  );
}

/** Desktop cart: fixed 400 px panel on the right (Figma D2, >= 1024 px). Replaces the cart bar and cart sheet. */
export function CartPanel({ lines, saving, error, onQty, onSave }) {
  return (
    <aside aria-label="Keranjang" className="fixed inset-y-0 right-0 z-10 hidden w-[400px] flex-col border-l border-hairline bg-surface lg:flex">
      <div className="flex items-baseline justify-between px-6 pt-7">
        <h2 className="text-[20px] font-semibold">Keranjang</h2>
        <span className="text-xs text-ink-3">{lines.length} barang</span>
      </div>
      <div className="flex-1 overflow-y-auto px-6">
        {error && (
          <p role="alert" className="mt-3 flex animate-shake gap-2 rounded-xl bg-danger-bg p-3 text-[13px] text-danger">
            <AlertIcon className="size-5 shrink-0" />{error}
          </p>
        )}
        {lines.length
          ? <ul className="mt-2">{lines.map((l) => <CartLine key={l.productId} line={l} saving={saving} onQty={(q) => onQty(l.productId, q)} />)}</ul>
          : (
            <div className="mt-6 space-y-1">
              <p className="text-[15px] font-semibold">Belum ada barang</p>
              <p className="text-[13px] text-ink-2">Klik barang di kiri untuk menambah. Barang timbangan meminta berat dulu.</p>
            </div>
          )}
      </div>
      <div className="px-6 pb-6">
        <Total lines={lines} />
        <Button busy={saving} disabled={!lines.length} onClick={onSave}>{error ? 'Coba lagi' : 'Simpan transaksi'}</Button>
      </div>
    </aside>
  );
}

export function StockWarningSheet({ lines, shortages, saving, onQty, onContinue, onSave, onBack }) {
  const names = shortages.length === 1 ? shortages[0].name : `${shortages.length} barang`;
  const shortIds = new Set(shortages.map((s) => s.productId));
  const shown = shortages.length ? lines.filter((l) => shortIds.has(l.productId)) : lines;
  return (
    <Sheet label="Stok kurang" onClose={onBack} locked={saving}>
      <h2 className="text-[17px] font-semibold">{shortages.length ? `Stok ${names} kurang` : 'Stok sudah cukup'}</h2>
      {shortages.map((s) => (
        <p key={s.productId} className="mt-2 text-[13px] text-ink-2">
          {shortages.length > 1 && `${s.name}: `}Tercatat {num(s.stock)} {s.unit}, di keranjang {num(s.qty)} {s.unit}. Kalau barangnya memang ada, lanjutkan. Selisih {num(s.short)} {s.unit} dicatat sebagai koreksi.
        </p>
      ))}
      <ul className="mt-1">
        {shown.map((l) => <CartLine key={l.productId} line={l} saving={saving} onQty={(q) => onQty(l.productId, q)} />)}
      </ul>
      <Total lines={lines} />
      <div className="space-y-2">
        <Button busy={saving} onClick={shortages.length ? onContinue : onSave}>
          {shortages.length ? 'Lanjutkan, catat koreksi' : 'Simpan transaksi'}
        </Button>
        <Button variant="outline" disabled={saving} onClick={onBack}>Batal, ubah jumlah</Button>
      </div>
    </Sheet>
  );
}

export function EmptyCartSheet({ onClose }) {
  return (
    <Sheet label="Keranjang kosong" onClose={onClose}>
      <h2 className="text-[17px] font-semibold">Keranjang kosong</h2>
      <p className="mt-2 mb-4 text-[13px] text-ink-2">Pilih minimal satu barang sebelum menyimpan transaksi.</p>
      <Button variant="dark" onClick={onClose}>Pilih barang</Button>
    </Sheet>
  );
}
