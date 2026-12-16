import { useMemo, useSyncExternalStore } from 'react';
import { parseLocation } from './routing.js';

const subscribe = (callback) => {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
};
const read = () => window.location.hash.slice(1) || '/';

// Router berbasis hash (#/produk). Tidak perlu pengaturan server dan aman dibuka dari alamat mana pun.
export function useLocation() {
  const raw = useSyncExternalStore(subscribe, read, () => '/');
  return useMemo(() => parseLocation(raw), [raw]);
}

export function navigate(to, { replace = false } = {}) {
  if (replace) window.location.replace(`#${to}`);
  else window.location.hash = to;
}

export function Link({ to, replace = false, children, ...props }) {
  return (
    <a href={`#${to}`} onClick={replace ? (e) => { e.preventDefault(); navigate(to, { replace }); } : undefined} {...props}>
      {children}
    </a>
  );
}
