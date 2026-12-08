import { useEffect, useRef } from 'react';

// Panel bawah. <dialog> bawaan menangani fokus dan tombol Escape.
export default function Sheet({ label, onClose, locked = false, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  const close = () => { if (!locked) onClose(); };

  return (
    <dialog ref={ref} aria-label={label}
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { if (e.target === ref.current) close(); }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md animate-sheet overflow-y-auto rounded-t-[18px] bg-surface p-0 text-ink shadow-float backdrop:bg-ink/50">
      <div className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
        {children}
      </div>
    </dialog>
  );
}
