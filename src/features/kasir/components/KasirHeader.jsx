import { USE_MOCK } from '../../../services/config.js';
import { dateText, rupiah } from '../lib/format.js';

export default function KasirHeader({ summary }) {
  return (
    <header className="flex items-end justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-ink-3">{dateText()}{USE_MOCK && ' · Data simulasi'}</p>
        <h1 className="text-[30px]/[34px] font-semibold tracking-[-0.03em]">Kasir</h1>
      </div>
      {summary && (
        <div className="text-right">
          <p className="text-xs font-medium text-ink-3">Hari ini · {summary.count} transaksi</p>
          <p className="text-[17px] font-semibold">{rupiah(summary.total)}</p>
        </div>
      )}
    </header>
  );
}
