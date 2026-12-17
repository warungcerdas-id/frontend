import { useState } from 'react';
import Button from './Button.jsx';
import { ChevronDownIcon, ChevronRightIcon, CheckIcon } from './icons.jsx';
import Sheet from './Sheet.jsx';

const chipTones = {
  danger: 'bg-danger-bg text-danger',
  warn: 'bg-warn-bg text-warn',
  ok: 'bg-daun-tint text-daun',
  muted: 'bg-sunken text-ink-2',
};

export const StatusChip = ({ tone = 'muted', children }) => (
  <span className={`shrink-0 self-start rounded px-1.5 py-0.5 text-xs font-medium ${chipTones[tone]}`}>{children}</span>
);

/** Deretan chip filter. items: [{ id, label, count }] */
export function Chips({ items, active, onSelect, label }) {
  return (
    <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
      {items.map(({ id, label: text, count }) => (
        <button key={id} type="button" aria-pressed={active === id} onClick={() => onSelect(id)}
          className={`min-h-10 shrink-0 rounded-full px-4 text-[13px] font-semibold ${active === id ? 'bg-ink text-white' : 'border border-hairline bg-surface'}`}>
          {text}{count !== undefined && <span className="ml-1.5 font-medium opacity-60">{count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Segmented({ items, active, onSelect, label }) {
  return (
    <div role="group" aria-label={label} className="grid rounded-xl bg-sunken p-1" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map(({ id, label: text }) => (
        <button key={id} type="button" aria-pressed={active === id} onClick={() => onSelect(id)}
          className={`min-h-10 rounded-[10px] text-[13px] font-semibold ${active === id ? 'bg-surface text-ink' : 'text-ink-3'}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Kelompok baris berpembatas garis tipis, tanpa bayangan. */
export const ListGroup = ({ children, label }) => (
  <ul aria-label={label} className="rounded-[14px] border border-hairline bg-surface px-3">{children}</ul>
);

/** Satu baris daftar. Beri onClick atau href supaya bisa ditekan. */
export function Row({ title, sub, right, rightSub, chip, onClick, muted = false }) {
  const body = (
    <>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[13px] font-semibold">{title}</span>
        {sub && <span className={`block text-xs ${muted ? 'text-ink-3' : 'text-ink-3'}`}>{sub}</span>}
      </span>
      {chip}
      {right !== undefined && (
        <span className="text-right">
          <span className="block text-[13px] font-semibold">{right}</span>
          {rightSub && <span className="block text-xs text-ink-3">{rightSub}</span>}
        </span>
      )}
      {onClick && <ChevronRightIcon className="size-4 shrink-0 text-ink-3" />}
    </>
  );
  const cls = 'flex min-h-14 w-full items-center gap-2 border-b border-hairline py-2.5 last:border-0';
  return (
    <li>
      {onClick ? <button type="button" onClick={onClick} className={cls}>{body}</button> : <div className={cls}>{body}</div>}
    </li>
  );
}

export const Skeleton = ({ className = 'h-16' }) => <div aria-hidden="true" className={`rounded-xl bg-sunken ${className}`} />;

export function ListSkeleton({ rows = 6, label = 'Memuat' }) {
  return (
    <div role="status" aria-label={label} className="space-y-2">
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-14" />)}
    </div>
  );
}

/** Pesan layar penuh untuk kosong, gagal, atau tidak ketemu. */
export function Message({ title, text, actionLabel, onAction, secondLabel, onSecond }) {
  return (
    <section className="space-y-3 pt-4">
      <h2 className="text-xl font-semibold">{title}</h2>
      {text && <p className="text-[15px] text-ink-2">{text}</p>}
      {actionLabel && <Button variant="dark" onClick={onAction}>{actionLabel}</Button>}
      {secondLabel && <Button variant="outline" onClick={onSecond}>{secondLabel}</Button>}
    </section>
  );
}

/** Panel bawah berisi daftar pilihan. options: [{ value, label, sub }] */
export function PickerSheet({ title, options, value, onPick, onClose }) {
  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className="mb-1 text-[17px] font-semibold">{title}</h2>
      <ul>
        {options.map((o) => (
          <li key={o.value} className="border-b border-line last:border-0">
            <button type="button" onClick={() => onPick(o.value)} aria-pressed={o.value === value}
              className="flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left text-[15px] active:bg-sunken">
              <span>
                <span className={o.value === value ? 'font-semibold' : ''}>{o.label}</span>
                {o.sub && <span className="block text-xs text-ink-3">{o.sub}</span>}
              </span>
              {o.value === value && <CheckIcon className="size-5 text-daun" />}
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

/**
 * Favorit and Semua stay as buttons; every category goes behind one "Kategori" button that opens a list.
 * Three fixed buttons, so nothing has to be swiped sideways. Category ids start with "cat:".
 */
export function CategoryChips({ chips, active, onSelect }) {
  const [picking, setPicking] = useState(false);
  const fixed = chips.filter((c) => !c.id.startsWith('cat:'));
  const categories = chips.filter((c) => c.id.startsWith('cat:'));
  const chosen = categories.find((c) => c.id === active);
  const pill = (on) => `flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-semibold ${on ? 'bg-ink text-white' : 'border border-hairline bg-surface'}`;
  return (
    <>
      <div role="group" aria-label="Pilih kategori" className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-2 sm:flex">
        {fixed.map(({ id, label, count }) => (
          <button key={id} type="button" aria-pressed={active === id} onClick={() => onSelect(id)} className={pill(active === id)}>
            {label}{count !== undefined && <span className="font-medium opacity-60">{count}</span>}
          </button>
        ))}
        {categories.length > 0 && (
          <button type="button" aria-haspopup="dialog" aria-pressed={!!chosen} onClick={() => setPicking(true)} className={pill(!!chosen)}>
            <span className="truncate">{chosen ? chosen.label : 'Kategori'}</span>
            <ChevronDownIcon className="size-4 shrink-0" />
          </button>
        )}
      </div>
      {picking && (
        <PickerSheet title="Kategori" value={chosen?.id ?? ''}
          options={categories.map((c) => ({ value: c.id, label: c.label, sub: c.count !== undefined ? `${c.count} barang` : undefined }))}
          onClose={() => setPicking(false)} onPick={(id) => { onSelect(id); setPicking(false); }} />
      )}
    </>
  );
}
