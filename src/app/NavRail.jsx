import { useState } from 'react';
import { Awning } from '../components/ui/Brand.jsx';
import Button from '../components/ui/Button.jsx';
import { HelpIcon, InsightIcon, LogoutIcon, SlidersIcon } from '../components/ui/icons.jsx';
import Sheet from '../components/ui/Sheet.jsx';
import { navItems, tabOf } from './navItems.js';
import { Link, useLocation } from './router.jsx';

// Second group, under a divider: pages that used to be reached through Rekap > Atur.
const moreItems = [
  { id: 'dasbor', label: 'Dasbor insight', short: 'Insight', to: '/dasbor', icon: InsightIcon },
  { id: 'pengaturan', label: 'Pengaturan', short: 'Atur', to: '/pengaturan', icon: SlidersIcon },
  { id: 'panduan', label: 'Panduan', short: 'Panduan', to: '/panduan', icon: HelpIcon },
];

// Full sidebar from 1280 px; between 1024 and 1279 px a compact rail (icon over a short label),
// so Kasir still fits its catalogue next to the cart panel.
function NavLink({ to, label, short, icon: Icon, current }) {
  return (
    <Link to={to} aria-current={current ? 'page' : undefined}
      className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium transition-colors xl:flex-row xl:gap-3 xl:px-3 xl:py-2.5 xl:text-sm ${
        current ? 'bg-ink font-semibold text-white' : 'text-ink-2 hover:bg-sunken hover:text-ink'}`}>
      <Icon className="size-5 shrink-0" />
      <span className="xl:hidden">{short ?? label}</span>
      <span className="hidden truncate xl:inline">{label}</span>
    </Link>
  );
}

const Group = ({ title, children }) => (
  <div>
    <p className="mb-1.5 hidden px-3 text-xs font-medium text-ink-3 xl:block">{title}</p>
    <div className="flex flex-col gap-1">{children}</div>
  </div>
);

/** Desktop navigation (>= 1024 px). The mobile bottom nav is hidden at that width. */
export default function NavRail({ user, onLogout }) {
  const { path } = useLocation();
  const active = tabOf(path);
  const first = path.split('/')[1];
  const [leaving, setLeaving] = useState(false);
  const initial = (user?.name ?? user?.username ?? '?').trim().charAt(0).toUpperCase();

  return (
    <>
      <nav aria-label="Menu utama" className="fixed inset-y-0 left-0 z-20 hidden w-24 flex-col gap-6 overflow-y-auto border-r border-hairline bg-surface px-3 py-5 lg:flex xl:w-60 xl:px-4">
        <Link to="/" aria-label="WarungCerdas, ke Kasir" className="flex items-center justify-center gap-3 xl:justify-start xl:px-2">
          <span className="block h-[34.5px] w-[31.2px] shrink-0"><Awning className="origin-top-left scale-[0.3]" /></span>
          <span className="hidden text-[17px] font-semibold tracking-[-0.01em] xl:inline">WarungCerdas</span>
        </Link>

        <Group title="Menu">
          {navItems.map((item) => (
            <NavLink key={item.id} to={item.to} icon={item.icon} label={item.railLabel ?? item.label} current={item.id === active} />
          ))}
        </Group>

        <div className="border-t border-hairline pt-5">
          <Group title="Lainnya">
            {moreItems.map((item) => <NavLink key={item.id} {...item} current={first === item.id} />)}
          </Group>
        </div>

        <div className="mt-auto space-y-3 border-t border-hairline pt-4">
          <div className="flex items-center justify-center gap-3 xl:justify-start xl:px-1" title={user?.name}>
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{initial}</span>
            <span className="hidden min-w-0 xl:block">
              <span className="block truncate text-sm font-semibold">{user?.name ?? 'Memuat profil…'}</span>
              {user?.username && <span className="block truncate text-xs text-ink-3">@{user.username}</span>}
            </span>
          </div>
          <button type="button" onClick={() => setLeaving(true)}
            className="flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-xl border border-line py-1.5 text-[11px] font-medium text-danger hover:bg-danger-bg xl:flex-row xl:gap-2 xl:text-sm">
            <LogoutIcon className="size-5 xl:size-4" />Keluar
          </button>
        </div>
      </nav>

      {leaving && (
        <Sheet label="Keluar" onClose={() => setLeaving(false)}>
          <h2 className="text-[17px] font-semibold">Keluar dari WarungCerdas?</h2>
          <p className="mt-1 mb-3 text-[13px] text-ink-2">Perlu masuk lagi untuk mencatat penjualan.</p>
          <div className="space-y-2">
            <Button variant="danger" onClick={() => { setLeaving(false); onLogout(); }}>Keluar</Button>
            <Button variant="outline" onClick={() => setLeaving(false)}>Batal</Button>
          </div>
        </Sheet>
      )}
    </>
  );
}
