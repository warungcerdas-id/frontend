import { navigate } from '../../app/router.jsx';
import { ChevronLeftIcon } from './icons.jsx';

/** Judul halaman tab: judul besar di kiri, satu aksi di kanan. sub = keterangan di bawah judul, hanya di desktop (Figma D2 sampai D5). */
export function TabHeader({ title, sub, action }) {
  return (
    <header className="flex items-center justify-between gap-3">
      <div>
        <h1 className="text-[30px]/[34px] font-semibold tracking-[-0.03em] lg:text-[32px]/[40px]">{title}</h1>
        {sub && <p className="mt-1 hidden text-[15px] text-ink-2 lg:block">{sub}</p>}
      </div>
      {action}
    </header>
  );
}

/** Pencarian dan chip saring: bertumpuk di ponsel, satu baris di desktop. */
export const FilterBar = ({ children }) => <div className="space-y-3 lg:flex lg:items-center lg:gap-3 lg:space-y-0">{children}</div>;

/** Judul halaman dalam. back = alamat halaman induk. */
export function SubHeader({ title, back, right }) {
  return (
    <header className="flex min-h-12 items-center gap-1">
      <button type="button" aria-label="Kembali" onClick={() => navigate(back)} className="-ml-2 grid size-11 place-items-center rounded-full">
        <ChevronLeftIcon className="size-6" />
      </button>
      <h1 className="flex-1 text-[17px] font-semibold">{title}</h1>
      {right}
    </header>
  );
}

export const darkAction = 'inline-flex min-h-10 items-center rounded-xl bg-ink px-4 text-[13px] font-semibold text-white';
export const outlineAction = 'inline-flex min-h-10 items-center rounded-xl border border-line bg-surface px-4 text-[13px] font-semibold text-ink';

/** Halaman tab: isi dengan ruang untuk menu bawah. */
export function TabPage({ children, narrow = false }) {
  // Widths follow Figma D7: lists 720 px on tablet, up to 1344 px on laptop. narrow = form-like tab pages stay at 720 px.
  return <main className={`mx-auto max-w-md space-y-3 px-4 pt-4 pb-32 md:max-w-[720px] lg:space-y-4 lg:pt-7 lg:pb-12 ${narrow ? '' : 'lg:max-w-[1344px] lg:px-8'}`}>{children}</main>;
}

/** Halaman dalam, dengan atau tanpa bilah tombol tetap di bawah. */
export function SubPage({ children, withBar = false, wide = false }) {
  // Forms and details: max 640 px from tablet up (Figma D7). wide = card grids (Panduan, Pengaturan, Dasbor) use the laptop width.
  return <main className={`mx-auto max-w-md space-y-3 px-4 pt-2 md:max-w-[640px] lg:pt-6 ${wide ? 'lg:max-w-[1120px] lg:px-8' : ''} ${withBar ? 'pb-40' : 'pb-12'}`}>{children}</main>;
}

/** Bilah tombol tetap di bawah, dipakai formulir. */
export function BottomBar({ children, wide = false }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-hairline bg-surface lg:left-24 xl:left-60">
      <div className={`mx-auto max-w-md space-y-2 md:max-w-[640px] ${wide ? 'lg:max-w-[1120px] lg:px-8' : ''} px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]`}>{children}</div>
    </div>
  );
}
