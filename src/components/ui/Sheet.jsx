import { useEffect, useRef } from 'react';

// Bottom sheet on phones, centered 440 px dialog from tablet up (Figma D7).
// The native <dialog> handles focus and the Escape key.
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
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-md animate-sheet overflow-y-auto rounded-t-[18px] bg-surface p-0 text-ink shadow-float backdrop:bg-ink/50 md:my-auto md:max-w-[440px] md:animate-pop md:rounded-[20px]">
      <div className="px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" />
        {children}
      </div>
    </dialog>
  );
}
