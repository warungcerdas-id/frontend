import { Link, useLocation } from './router.jsx';
import { navItems as items, tabOf } from './navItems.js';

export { tabOf };

// Figma "TabBar" (Hi-Fi Mobile v2): icons only, the active tab widens into a pill with its name.
// The AI button stays fixed in the middle; Kasir/Produk share the left half and Stok/Rekap the right,
// so a wider pill never pushes the AI button off centre.
function Tab({ label, to, icon: Icon, current }) {
  return (
    <Link to={to} aria-label={label} aria-current={current ? 'page' : undefined}
      className={`flex shrink-0 items-center gap-1.5 rounded-full bg-sunken ${current ? 'pr-2.5' : ''}`}>
      <span className={`grid size-11 place-items-center rounded-full ${current ? 'bg-ink text-white' : ''}`}><Icon className="size-5" /></span>
      {current && <span className="text-[13px]/[18px] font-semibold">{label}</span>}
    </Link>
  );
}

export default function BottomNav() {
  const { path } = useLocation();
  const active = tabOf(path);
  const center = items.find((i) => i.center);
  const sides = items.filter((i) => !i.center);
  const half = (list) => (
    <div className="flex flex-1 items-center justify-evenly">
      {list.map((item) => <Tab key={item.id} {...item} current={item.id === active} />)}
    </div>
  );
  const CenterIcon = center.icon;
  const aiActive = center.id === active;

  return (
    <nav aria-label="Menu utama" className="relative rounded-t-3xl bg-surface pt-2.5 pb-[max(1.75rem,env(safe-area-inset-bottom))] drop-shadow-[0_-4px_8px_rgb(18_20_18/0.1)]">
      <div className="flex items-center">
        {half(sides.slice(0, 2))}
        <div className="relative w-[72px] shrink-0 self-stretch">
          <Link to={center.to} aria-label={center.label} aria-current={aiActive ? 'page' : undefined}
            className="absolute -top-9 left-0 grid size-[72px] place-items-center rounded-full bg-surface">
            <span className="grid size-15 place-items-center rounded-full bg-ink text-white"><CenterIcon className="size-7" /></span>
          </Link>
          {aiActive && <span aria-hidden="true" className="absolute inset-x-0 top-[34px] text-center text-[13px]/[18px] font-semibold">{center.label}</span>}
        </div>
        {half(sides.slice(2))}
      </div>
    </nav>
  );
}
