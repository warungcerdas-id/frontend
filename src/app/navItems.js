import { BoxIcon, CartIcon, ChartIcon, ChatIcon, ClipboardIcon } from '../components/ui/icons.jsx';

// Shared by the mobile bottom nav and the desktop rail.
export const navItems = [
  { id: 'kasir', label: 'Kasir', to: '/', icon: CartIcon },
  { id: 'produk', label: 'Produk', to: '/produk', icon: BoxIcon },
  { id: 'ai', label: 'Asisten', to: '/ai', icon: ChatIcon, center: true },
  { id: 'stok', label: 'Stok', to: '/stok', icon: ClipboardIcon },
  { id: 'rekap', label: 'Rekap', to: '/rekap', icon: ChartIcon },
];

export const tabOf = (path) => {
  const first = path.split('/')[1] ?? '';
  return navItems.find((i) => (first === '' ? i.to === '/' : i.to === `/${first}`))?.id ?? null;
};
