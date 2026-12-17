export default function Toast({ icon: Icon, title, text, actionLabel, onAction }) {
  return (
    <div role="status" className="flex animate-rise items-center gap-3 rounded-xl bg-ink px-3 py-2.5 text-white shadow-float">
      {Icon && <Icon className="size-5 shrink-0" />}
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">{title}</p>
        <p className="text-xs text-white/75">{text}</p>
      </div>
      {actionLabel && (
        <button type="button" onClick={onAction} className="min-h-10 rounded-[10px] bg-kunyit px-3 text-[13px] font-semibold text-ink">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
