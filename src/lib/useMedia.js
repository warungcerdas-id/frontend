import { useSyncExternalStore } from 'react';

// Matches the Tailwind `lg` breakpoint (Figma D7: laptop layout from 1024 px).
export const DESKTOP_QUERY = '(min-width: 1024px)';

export function useMedia(query) {
  return useSyncExternalStore(
    (callback) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', callback);
      return () => list.removeEventListener('change', callback);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const useIsDesktop = () => useMedia(DESKTOP_QUERY);
