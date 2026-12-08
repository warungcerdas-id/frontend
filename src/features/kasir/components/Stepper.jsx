import { roundQty, stepFor } from '../lib/cart.js';
import { qtyText } from '../lib/format.js';

export default function Stepper({ item, onChange }) {
  const step = stepFor(item);
  const button = 'grid size-10 place-items-center text-xl';
  return (
    <div className="flex items-center rounded-[10px] bg-sunken">
      <button type="button" className={button} aria-label={`Kurangi ${item.name}`} onClick={() => onChange(Math.max(0, roundQty(item.qty - step)))}>−</button>
      <output className="min-w-12 text-center text-[13px] font-semibold">{qtyText(item.qty, item)}</output>
      <button type="button" className={button} aria-label={`Tambah ${item.name}`} onClick={() => onChange(roundQty(item.qty + step))}>+</button>
    </div>
  );
}
