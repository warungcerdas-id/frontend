import { BoxIcon, CameraIcon, CartIcon, ChartIcon, ClipboardIcon } from '../components/ui/icons.jsx';

// Shared by the mobile bottom nav and the desktop rail.
export const navItems = [
  { id: 'kasir', label: 'Kasir', to: '/', icon: CartIcon },
  { id: 'produk', label: 'Produk', to: '/produk', icon: BoxIcon },
  // Center button (Figma "AI"): photo stock counting, the only AI the team ships.
  { id: 'ai', label: 'AI', railLabel: 'AI foto', to: '/ai', icon: CameraIcon, center: true },
  { id: 'stok', label: 'Stok', to: '/stok', icon: ClipboardIcon },
  { id: 'rekap', label: 'Rekap', to: '/rekap', icon: ChartIcon },
];

export const tabOf = (path) => {
  const first = path.split('/')[1] ?? '';
  return navItems.find((i) => (first === '' ? i.to === '/' : i.to === `/${first}`))?.id ?? null;
};
