const styles = {
  primary: 'bg-kunyit text-ink active:bg-kunyit-press',
  dark: 'bg-ink text-white',
  outline: 'border border-line bg-surface text-ink',
  danger: 'bg-danger-bg text-danger',
};

export default function Button({ variant = 'primary', busy = false, busyLabel = 'Menyimpan...', disabled, className = '', children, ...props }) {
  const off = busy || disabled;
  return (
    <button type="button" {...props} disabled={off} aria-busy={busy}
      className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition-transform active:scale-[0.97] ${off ? 'bg-sunken text-ink-2 active:scale-100' : styles[variant]} ${className}`}
      >
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
      {busy ? busyLabel : children}
    </button>
  );
}
