import { BoxIcon, CartIcon, ChartIcon, ChatIcon, ClipboardIcon } from '../components/ui/icons.jsx';
import { Link, useLocation } from './router.jsx';

const items = [
  { id: 'kasir', label: 'Kasir', to: '/', icon: CartIcon },
  { id: 'produk', label: 'Produk', to: '/produk', icon: BoxIcon },
  { id: 'ai', label: 'Asisten', to: '/ai', icon: ChatIcon, center: true },
  { id: 'stok', label: 'Stok', to: '/stok', icon: ClipboardIcon },
  { id: 'rekap', label: 'Rekap', to: '/rekap', icon: ChartIcon },
];

export const tabOf = (path) => {
  const first = path.split('/')[1] ?? '';
  return items.find((i) => (first === '' ? i.to === '/' : i.to === `/${first}`))?.id ?? null;
};

export default function BottomNav() {
  const { path } = useLocation();
  const active = tabOf(path);

  return (
    <nav aria-label="Menu utama" className="rounded-t-[18px] bg-surface px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-float">
      <div className="flex items-center justify-between">
        {items.map(({ id, label, to, icon: Icon, center }) => {
          const current = id === active;
          if (center) {
            return (
              <Link key={id} to={to} aria-label={label} aria-current={current ? 'page' : undefined}
                className="-mt-7 flex flex-col items-center gap-0.5">
                <span className={`grid size-14 place-items-center rounded-full border-4 border-surface bg-ink text-white ${current ? 'ring-2 ring-kunyit' : ''}`}>
                  <Icon className="size-6" />
                </span>
                <span className="text-[11px] font-semibold">{label}</span>
              </Link>
            );
          }
          return (
            <Link key={id} to={to} aria-label={label} aria-current={current ? 'page' : undefined}
              className={`flex items-center gap-2 rounded-full ${current ? 'bg-sunken pr-3' : ''}`}>
              <span className={`grid size-11 place-items-center rounded-full ${current ? 'bg-ink text-white' : 'bg-sunken'}`}><Icon /></span>
              {current && <span className="text-xs font-semibold">{label}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
