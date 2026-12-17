import { useEffect } from 'react';
import { CloseIcon } from './icons.jsx';
import { BottomBar, SubHeader, SubPage } from './Page.jsx';

/**
 * Right-hand detail panel, 440 px (Figma D3/D4, >= 1024 px). Only rendered on desktop.
 * Escape closes it unless a dialog inside is open (the dialog handles Escape first).
 */
export function SidePanel({ title, label = title, onClose, footer, children }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <aside aria-label={label} className="fixed inset-y-0 right-0 z-20 flex w-[440px] animate-panel flex-col border-l border-hairline bg-surface shadow-float">
      <header className="flex min-h-18 items-center gap-2 px-6 pt-4">
        <h2 className="flex-1 truncate text-[20px] font-semibold">{title}</h2>
        <button type="button" aria-label="Tutup" onClick={onClose} className="-mr-2 grid size-11 place-items-center rounded-full">
          <CloseIcon />
        </button>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto px-6 pb-6">{children}</div>
      {footer && <div className="space-y-2 border-t border-hairline px-6 pt-4 pb-6">{footer}</div>}
    </aside>
  );
}

/**
 * One detail screen, two layouts: a full page on phones and tablets, a side panel on desktop.
 * panel = render inside SidePanel; back = parent route for the page header.
 */
export function DetailShell({ panel, title, back, onClose, footer, children }) {
  if (panel) return <SidePanel title={title} onClose={onClose} footer={footer}>{children}</SidePanel>;
  return (
    <>
      <SubPage withBar={Boolean(footer)}>
        <SubHeader title={title} back={back} />
        {children}
      </SubPage>
      {footer && <BottomBar>{footer}</BottomBar>}
    </>
  );
}
