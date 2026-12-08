import { BoxIcon, CartIcon, ChartIcon, ChatIcon, ClipboardIcon } from '../components/ui/icons.jsx';

const Item = ({ label, icon: Icon, onClick }) => (
  <button type="button" aria-label={label} onClick={onClick} className="grid size-11 place-items-center rounded-full bg-sunken">
    <Icon />
  </button>
);

// Hanya Kasir yang dibuat di modul ini. Navigasi ke halaman lain disambungkan saat integrasi.
export default function BottomNav({ onUnavailable }) {
  return (
    <nav aria-label="Menu utama" className="rounded-t-[18px] bg-surface px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-float">
      <div className="flex items-center justify-between">
        <span aria-current="page" className="flex items-center gap-2 rounded-full bg-sunken pr-3">
          <span className="grid size-11 place-items-center rounded-full bg-ink text-white"><CartIcon /></span>
          <span className="text-xs font-semibold">Kasir</span>
        </span>
        <Item label="Produk" icon={BoxIcon} onClick={() => onUnavailable('Produk')} />
        <button type="button" aria-label="AI" onClick={() => onUnavailable('AI')}
          className="-mt-7 grid size-14 place-items-center rounded-full border-4 border-surface bg-ink text-white">
          <ChatIcon className="size-6" />
        </button>
        <Item label="Stok" icon={ClipboardIcon} onClick={() => onUnavailable('Stok')} />
        <Item label="Rekap" icon={ChartIcon} onClick={() => onUnavailable('Rekap')} />
      </div>
    </nav>
  );
}
