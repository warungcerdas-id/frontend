import { Awning } from '../components/ui/Brand.jsx';
import { SlidersIcon } from '../components/ui/icons.jsx';
import { navItems, tabOf } from './navItems.js';
import { Link, useLocation } from './router.jsx';

const settingsPaths = ['pengaturan', 'panduan'];

// Figma rail: the same awning mark as the splash, about 44 px wide.
const Logo = () => <span className="block h-12 w-11"><Awning className="origin-top-left scale-[0.42]" /></span>;

function RailLink({ to, label, icon: Icon, current, center }) {
  let iconClass = 'h-10 w-14 rounded-xl';
  if (center) iconClass = 'size-14 rounded-full bg-ink text-white';
  else if (current) iconClass += ' bg-ink text-white';
  return (
    <Link to={to} aria-label={label} aria-current={current ? 'page' : undefined}
      className="flex min-h-14 flex-col items-center gap-1 rounded-xl">
      <span className={`grid place-items-center ${iconClass} ${center && current ? 'ring-2 ring-kunyit' : ''}`}><Icon /></span>
      <span className={`text-[11px] ${current ? 'font-semibold' : 'font-medium text-ink-2'}`}>{label}</span>
    </Link>
  );
}

/** Desktop navigation (>= 1024 px). The mobile bottom nav is hidden at that width. */
export default function NavRail() {
  const { path } = useLocation();
  const active = tabOf(path);
  const inSettings = settingsPaths.includes(path.split('/')[1]);

  return (
    <nav aria-label="Menu utama" className="fixed inset-y-0 left-0 z-20 hidden w-24 flex-col items-center border-r border-hairline bg-surface py-5 lg:flex">
      <Link to="/" aria-label="WarungCerdas, ke Kasir" className="mb-6"><Logo /></Link>
      <div className="flex flex-col gap-3">
        {navItems.map((item) => <RailLink key={item.id} {...item} current={item.id === active} />)}
      </div>
      <div className="mt-auto">
        <RailLink to="/pengaturan" label="Atur" icon={SlidersIcon} current={inSettings} />
      </div>
    </nav>
  );
}
