const Icon = ({ d, className = 'size-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const make = (d) => (props) => <Icon d={d} {...props} />;

export const CartIcon = make('M3 4h2l2.4 11h10.2L20 8H6.2M9 20h.01M17 20h.01');
export const BoxIcon = make('M12 3l8 4.5v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9');
export const ChatIcon = make('M4 5h10M20 11v6H9l-5 4V5M8 10h7M8 13h5M18 2v6M15 5h6');
export const ClipboardIcon = make('M9 4h6v3H9zM9 5H6v16h12V5h-3M9 12h.01M12 12h4M9 16h.01M12 16h4');
export const ChartIcon = make('M4 4v16h16M9 16v-5M13 16V8M17 16v-3');
export const SearchIcon = make('M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4');
export const CheckIcon = make('M5 12.500l4.500 4.500L19 7.500');
export const AlertIcon = make('M12 8v5M12 16.500h.01M12 3a9 9 0 100 18 9 9 0 000-18z');
export const OfflineIcon = make('M3 3l18 18M8.500 16a5 5 0 017 0M5 12.500a10 10 0 015-2.700M15 10.200a10 10 0 014 2.300M12 20h.01');
export const ChevronLeftIcon = make('M15 5l-7 7 7 7');
export const ChevronRightIcon = make('M9 5l7 7-7 7');
export const ChevronDownIcon = make('M6 9l6 6 6-6');
export const SlidersIcon = make('M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4');
export const CloseIcon = make('M6 6l12 12M18 6L6 18');
export const InsightIcon = make('M4 4v16h16M8 15l3.5-4 3 2.5L20 7');
export const HelpIcon = make('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M12 17h.01');
export const LogoutIcon = make('M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10');
export const LockIcon = make('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3');
export const CameraIcon = make('M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z');
export const ImageIcon = make('M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01');
