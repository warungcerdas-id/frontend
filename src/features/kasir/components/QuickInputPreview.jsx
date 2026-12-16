import { useState } from 'react';
import Button from '../../../components/ui/Button.jsx';
import { AlertIcon } from '../../../components/ui/icons.jsx';
import { parseQuickInput } from '../lib/quickInput.js';
import { addQty, cartTotal, setQty, subtotal } from '../lib/cart.js';
import { qtyText, rupiah } from '../lib/format.js';
import Stepper from './Stepper.jsx';

const warnings = {
  unknown: (term) => `“${term}” belum ada di katalog. Barang lain tetap bisa dimasukkan.`,
  ambiguous: (term) => `“${term}” cocok dengan beberapa barang. Ketik namanya lebih lengkap.`,
  invalid: (term) => `Jumlah atau satuan untuk “${term}” tidak cocok. Periksa lagi.`,
};

// Beri key={text} dari induk agar daftar dibaca ulang setiap teks berubah.
export default function QuickInputPreview({ text, products, onAdd, onUnknown }) {
  const [parsed] = useState(() => parseQuickInput(text, products));
  const [draft, setDraft] = useState(() => parsed.reduce((lines, r) => (r.product ? addQty(lines, r.product, r.qty) : lines), []));
  const problems = parsed.filter((r) => r.problem);

  return (
    <section className="space-y-3">
      <h2 className="text-[13px] font-semibold">Yang terbaca</h2>
      {draft.length > 0 && (
        <ul className="rounded-[14px] border border-hairline bg-surface px-3">
          {draft.map((l) => (
            <li key={l.productId} className="flex items-center gap-2 border-b border-hairline py-2.5 last:border-0">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold">{l.name}</p>
                <p className="text-xs text-ink-3">{qtyText(l.qty, l)} × {rupiah(l.unitPrice)}</p>
              </div>
              <Stepper item={l} onChange={(q) => setDraft((d) => setQty(d, l.productId, q))} />
              <p className="min-w-18 text-right text-[13px] font-semibold">{rupiah(subtotal(l))}</p>
            </li>
          ))}
        </ul>
      )}
      {problems.map((r, i) => (
        <div key={i} className="space-y-2">
          <p className="flex gap-2 rounded-xl bg-warn-bg p-3 text-[13px] text-warn">
            <AlertIcon className="size-5 shrink-0" />{warnings[r.problem](r.term)}
          </p>
          {r.problem === 'unknown' && <Button variant="outline" onClick={() => onUnknown(r.term)}>Tambah “{r.term}” ke katalog</Button>}
        </div>
      ))}
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] text-ink-2">Total</span>
        <span className="text-2xl font-semibold">{rupiah(cartTotal(draft))}</span>
      </div>
      <Button disabled={!draft.length} onClick={() => onAdd(draft)}>Masukkan {draft.length} barang</Button>
    </section>
  );
}
