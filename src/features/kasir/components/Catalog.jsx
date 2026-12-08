import Button from '../../../components/ui/Button.jsx';
import { SearchIcon } from '../../../components/ui/icons.jsx';
import { num, qtyText, rupiah } from '../lib/format.js';

export function SearchBar({ value, onChange }) {
  return (
    <label className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-daun">
      <SearchIcon className="size-5 text-ink-3" />
      <input value={value} onChange={(e) => onChange(e.target.value)} type="search" enterKeyHint="search"
        aria-label="Cari barang atau ketik cepat" placeholder="Cari, atau ketik “telur 2 kg, kopi 3”"
        className="w-full bg-transparent text-[15px] outline-none focus-visible:outline-none placeholder:text-ink-3" />
    </label>
  );
}

export function CategoryChips({ chips, active, onSelect }) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
      {chips.map(({ id, label, count }) => (
        <button key={id} type="button" aria-pressed={active === id} onClick={() => onSelect(id)}
          className={`min-h-10 shrink-0 rounded-full px-4 text-[13px] font-semibold ${active === id ? 'bg-ink text-white' : 'border border-hairline bg-surface'}`}>
          {label}{count !== undefined && <span className="ml-1.5 font-medium opacity-60">{count}</span>}
        </button>
      ))}
    </div>
  );
}

function Status({ product }) {
  const tag = 'self-start rounded px-1.5 py-0.5 text-xs font-medium';
  const stock = `${num(product.stock)} ${product.unit}`;
  if (product.expiredQty > 0) return <span className={`${tag} bg-danger-bg text-danger`}>{num(product.expiredQty)} kedaluwarsa</span>;
  if (product.nearExpiry) return <span className={`${tag} bg-warn-bg text-warn`}>Hampir kedaluwarsa</span>;
  if (product.stock <= product.lowStockThreshold) return <span className={`${tag} bg-warn-bg text-warn`}>Sisa {stock} · menipis</span>;
  return <span className="text-xs text-ink-3">{stock}{product.isWeighed && ' · timbang'}</span>;
}

const grid = 'grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4';

export function ProductGrid({ products, lines, onPick, disabled }) {
  return (
    <ul className={grid}>
      {products.map((p) => {
        const line = lines.find((l) => l.productId === p.id);
        return (
          <li key={p.id} className="flex">
            <button type="button" onClick={() => onPick(p)} disabled={disabled}
              className={`flex min-h-26 w-full flex-col rounded-xl border bg-surface p-3 text-left transition-transform active:scale-[0.97] ${line ? 'border-ink ring-1 ring-ink' : 'border-hairline'}`}>
              <span className="flex items-start justify-between gap-1">
                <span className="text-[13px] font-semibold">{p.name}</span>
                {line && <span className="shrink-0 rounded-full bg-kunyit px-2 py-0.5 text-xs font-semibold">{qtyText(line.qty, p)}</span>}
              </span>
              <span className="mt-auto pt-3 text-[15px] font-semibold">
                {rupiah(p.price)} <span className="text-xs font-medium text-ink-3">/{p.unit}</span>
              </span>
              <Status product={p} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function CatalogSkeleton() {
  return (
    <div className={grid} role="status" aria-label="Memuat barang">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="min-h-26 space-y-2 rounded-xl border border-hairline bg-surface p-3">
          <div className="h-3 w-3/4 rounded bg-sunken" />
          <div className="h-3 w-1/2 rounded bg-sunken" />
          <div className="h-3 w-1/3 rounded bg-sunken" />
        </div>
      ))}
    </div>
  );
}

export function CatalogMessage({ title, text, actionLabel, onAction, secondLabel, onSecond }) {
  return (
    <section className="space-y-3 pt-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-[15px] text-ink-2">{text}</p>
      {actionLabel && <Button variant="dark" onClick={onAction}>{actionLabel}</Button>}
      {secondLabel && <Button variant="outline" onClick={onSecond}>{secondLabel}</Button>}
    </section>
  );
}
