import { useEffect, useState } from 'react';
import { navigate } from '../../app/router.jsx';
import { ListGroup, ListSkeleton, Message, Row, Segmented, StatusChip } from '../../components/ui/Bits.jsx';
import { OfflineIcon, SlidersIcon } from '../../components/ui/icons.jsx';
import { TabHeader, TabPage } from '../../components/ui/Page.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { dateShort, dayLong, dayOf, rangeText, timeText, todayIso, weekdayShort } from '../../lib/dates.js';
import { num, rupiah } from '../../lib/format.js';
import { errorText } from '../../lib/messages.js';
import { useLoad } from '../../lib/useLoad.js';
import { useIsDesktop } from '../../lib/useMedia.js';
import { USE_MOCK } from '../../services/config.js';
import { api } from '../../services/index.js';
import { getSettings } from '../../services/settings.js';
import { periodRange, perDay } from '../dasbor/lib/insight.js';
import { STATUS_LABEL, STATUS_TONE } from '../stok/lib/status.js';
import { loadStockRows } from '../stok/StokPage.jsx';

const PERIODS = [{ id: 'today', label: 'Hari ini' }, { id: '7d', label: '7 hari' }, { id: 'month', label: 'Bulan ini' }];

async function loadRekap(period) {
  const today = todayIso();
  const { from, to } = periodRange(period, today);
  const { expDays } = getSettings();
  const [summary, txs, rows] = await Promise.all([
    api.recap.summary({ dateFrom: from, dateTo: to, expDays }),
    api.transactions.list({ dateFrom: from, dateTo: to }),
    loadStockRows().catch(() => []), // daftar tindakan tidak boleh menggagalkan angka penjualan
  ]);
  return { period, from, to, today, expDays, summary, txs: [...txs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), rows };
}

export default function RekapPage({ query }) {
  const toast = useToast();
  const [period, setPeriod] = useState(PERIODS.some((p) => p.id === query.periode) ? query.periode : '7d');
  const { status, data, error, reload } = useLoad(() => loadRekap(period), [period]);
  const fresh = data?.period === period ? data : null;
  const desktop = useIsDesktop();
  const range = periodRange(period, todayIso());

  useEffect(() => {
    if (status === 'stale') toast.show({ icon: OfflineIcon, title: 'Koneksi terputus', text: 'Angka bisa belum yang terbaru.', actionLabel: 'Muat ulang', onAction: reload });
  }, [status, toast, reload]);

  let content;
  if (!fresh && status === 'error') {
    content = <Message title="Rekap belum bisa dimuat" text={error?.code === 'NETWORK' ? 'Koneksi internet terputus. Catatan penjualan tetap aman.' : errorText(error)} actionLabel="Muat ulang" onAction={reload} />;
  } else if (!fresh) content = <ListSkeleton rows={5} label="Memuat rekap" />;
  else content = desktop ? <DesktopBody d={fresh} /> : <Body d={fresh} />;

  // Desktop (Figma D5): periods sit in the header and settings live in the rail, so no settings button.
  const periods = <Segmented items={PERIODS} active={period} onSelect={setPeriod} label="Periode rekap" />;
  return (
    <TabPage>
      <TabHeader title="Rekap" sub={desktop ? `Penjualan ${rangeText(range.from, range.to)}` : null} action={desktop ? <div className="w-[340px]">{periods}</div> : (
        <button type="button" aria-label="Pengaturan" onClick={() => navigate('/pengaturan')} className="grid size-11 place-items-center rounded-xl bg-sunken"><SlidersIcon /></button>
      )} />
      {!desktop && periods}
      {content}
    </TabPage>
  );
}

const card = 'rounded-[18px] border border-hairline bg-surface p-6';
const PERIOD_TITLE = { today: 'Penjualan hari ini', '7d': 'Penjualan 7 hari', month: 'Penjualan bulan ini' };

// One line per product that needs attention, most urgent first.
function actionSub(r, expDays) {
  if (r.primary === 'expired') return `${num(r.expired)} ${r.product.unit}, pisahkan dari rak`;
  if (r.primary === 'near') return r.nearestExp ? `EXP ${dateShort(r.nearestExp)}` : `≤ ${expDays} hari lagi`;
  return `Sisa ${num(r.product.stock)} ${r.product.unit}`;
}

/** Desktop Rekap (Figma D5 "Rekap 7 hari"): sales card with chart, action list, best sellers, latest sales. */
function DesktopBody({ d }) {
  const { summary, txs, rows, period, from, to, expDays } = d;
  const average = summary.transactions ? summary.revenue / summary.transactions : 0;
  const empty = summary.transactions === 0;
  const flagged = rows.filter((r) => r.flags.expired || r.flags.near || r.flags.low);
  const urgent = ['expired', 'near', 'low'].flatMap((k) => flagged.filter((r) => r.primary === k)).slice(0, 5);

  return (
    <div className="grid grid-cols-12 gap-4">
      <section aria-label="Ringkasan penjualan" className={`${card} ${flagged.length ? 'col-span-8' : 'col-span-12'}`}>
        <p className="text-[13px] font-medium text-ink-2">{PERIOD_TITLE[period]}</p>
        <p className="mt-3 text-[44px]/[52px] font-semibold tracking-[-0.03em]">{rupiah(summary.revenue)}</p>
        <p className="mt-2 text-sm text-ink-2">{num(summary.transactions)} transaksi{summary.transactions ? `, rata-rata ${rupiah(average)}` : ''}</p>
        {empty
          ? <div className="mt-6"><Message title="Belum ada penjualan" text="Penjualan yang dicatat di Kasir akan muncul di sini." actionLabel="Catat penjualan" onAction={() => navigate('/')} /></div>
          : period === '7d' && <Chart large days={perDay(txs.map((t) => ({ date: dayOf(t.createdAt), total: t.total })), from, to)} />}
      </section>

      {flagged.length > 0 && (
        <section aria-label="Perlu tindakan" className={`${card} col-span-4`}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-[17px] font-semibold">Perlu tindakan</h2>
            <span className="text-[13px] text-ink-2">{flagged.length} barang</span>
          </div>
          <ul className="mt-3 divide-y divide-hairline">
            {urgent.map((r) => (
              <li key={r.product.id}>
                <button type="button" onClick={() => navigate(`/stok?pilih=${r.product.id}`)} className="flex w-full items-center gap-3 py-3 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{r.product.name}</span>
                    <span className="block text-[13px] text-ink-2">{actionSub(r, expDays)}</span>
                  </span>
                  <StatusChip tone={STATUS_TONE[r.primary]}>{STATUS_LABEL[r.primary]}</StatusChip>
                </button>
              </li>
            ))}
          </ul>
          {flagged.length > urgent.length && (
            <button type="button" onClick={() => navigate('/stok')} className="mt-2 text-[13px] font-semibold text-daun">Lihat semua di Stok</button>
          )}
        </section>
      )}

      {!empty && (
        <>
          <section aria-label="Barang laku" className={`${card} col-span-6`}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[17px] font-semibold">Barang laku</h2>
              {USE_MOCK && <StatusChip tone="muted">Data simulasi</StatusChip>}
            </div>
            {period === 'today' || !summary.top.length ? (
              <p className="mt-3 text-sm text-ink-2">Barang laku muncul setelah ada transaksi selama 7 hari.</p>
            ) : (
              <ul className="mt-3 divide-y divide-hairline">
                {summary.top.slice(0, 3).map((t) => (
                  <li key={t.productId} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold">{t.name}</span>
                      <span className="block text-[13px] text-ink-2">{num(t.qty)} {t.unit} terjual</span>
                    </span>
                    <span className="text-[15px] font-semibold">{rupiah(t.revenue)}</span>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => navigate('/dasbor')} className="mt-3 text-sm font-semibold text-daun">Buka dasbor insight →</button>
          </section>

          <section aria-label="Transaksi terakhir" className={`${card} col-span-6`}>
            <div className="flex items-baseline justify-between">
              <h2 className="text-[17px] font-semibold">Transaksi terakhir</h2>
              <button type="button" onClick={() => navigate('/rekap/transaksi')} className="text-[13px] font-semibold text-daun">Lihat semua</button>
            </div>
            <ul className="mt-3 divide-y divide-hairline">
              {txs.slice(0, 3).map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => navigate(`/rekap/transaksi/${t.id}`)} className="flex w-full items-center justify-between gap-3 py-3.5 text-left text-[15px]">
                    <span>{timeText(t.createdAt)} · {t.itemCount} barang</span>
                    <span className="font-semibold">{rupiah(t.total)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function Body({ d }) {
  const { summary, txs, rows, period, from, to, today, expDays } = d;
  const average = summary.transactions ? summary.revenue / summary.transactions : 0;
  const empty = summary.transactions === 0;
  const simulasi = USE_MOCK ? ', data simulasi' : '';

  const label = period === 'today' ? dayLong(today) : period === '7d' ? `Penjualan · ${rangeText(from, to)}` : `${rangeText(from, to)}${simulasi}`;
  const flagged = rows.filter((r) => r.flags.expired || r.flags.near || r.flags.low);
  const need = [
    { id: 'expired', filter: 'kedaluwarsa', title: 'Kedaluwarsa', list: rows.filter((r) => r.flags.expired), tone: 'text-danger' },
    { id: 'near', filter: 'hampir', title: 'Hampir kedaluwarsa', list: rows.filter((r) => r.flags.near), tone: 'text-warn' },
    { id: 'low', filter: 'menipis', title: 'Stok menipis', list: rows.filter((r) => r.flags.low), tone: 'text-ink' },
  ].filter((n) => n.list.length);
  const needSub = (n) => {
    const names = n.list.slice(0, 2);
    const more = n.list.length > 2 ? `, +${n.list.length - 2}` : '';
    if (n.id === 'expired') return `${names[0].product.name} · ${num(names[0].expired)} ${names[0].product.unit}, pisahkan dari rak${n.list.length > 1 ? `, +${n.list.length - 1}` : ''}`;
    if (n.id === 'near') return `${names.map((r) => r.product.name).join(', ')}${more} · ≤ ${expDays} hari`;
    return `${names.map((r) => `${r.product.name} ${num(r.product.stock)} ${r.product.unit}`).join(', ')}${more} · di bawah batas`;
  };

  return (
    <div className="space-y-4">
      <section>
        <p className="text-xs font-medium text-ink-3">{label}</p>
        <p className={`font-semibold tracking-[-0.03em] ${period === 'today' ? 'text-[34px]/[40px]' : 'text-[32px]/[38px]'}`}>{rupiah(summary.revenue)}</p>
        <p className="text-[13px] text-ink-2">
          {num(summary.transactions)} transaksi{summary.transactions ? (period === 'today' ? `, rata-rata ${rupiah(average)}` : ` · ${rupiah(average)} rata-rata`) : ''}
        </p>
      </section>

      {empty ? (
        <Message title="Belum ada penjualan" text="Penjualan yang dicatat di Kasir akan muncul di sini." actionLabel="Catat penjualan" onAction={() => navigate('/')} />
      ) : (
        <>
          {period === '7d' && <Chart days={perDay(txs.map((t) => ({ date: dayOf(t.createdAt), total: t.total })), from, to)} />}

          {period !== '7d' && (
            <section className="space-y-2">
              <h2 className="text-[13px] font-semibold">Transaksi terakhir</h2>
              <ListGroup label="Transaksi terakhir">
                {txs.slice(0, 3).map((t) => (
                  <Row key={t.id} title={timeText(t.createdAt)} sub={`${t.itemCount} barang`} right={rupiah(t.total)} onClick={() => navigate(`/rekap/transaksi/${t.id}`)} />
                ))}
                <Row title="Lihat semua transaksi" onClick={() => navigate('/rekap/transaksi')} />
              </ListGroup>
            </section>
          )}

          {period === 'today' ? (
            <section className="space-y-1">
              <h2 className="text-[15px] font-semibold">Barang laku dan lambat belum bisa dihitung</h2>
              <p className="text-[13px] text-ink-2">Muncul setelah ada transaksi selama 7 hari.</p>
            </section>
          ) : summary.top.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-[13px] font-semibold">Barang laku</h2>
              <ListGroup label="Barang laku">
                {summary.top.map((t) => <Row key={t.productId} title={t.name} sub={`${num(t.qty)} ${t.unit} terjual`} right={rupiah(t.revenue)} />)}
              </ListGroup>
            </section>
          )}
        </>
      )}

      {period !== 'today' && need.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[13px] font-semibold">Perlu tindakan</h2>
            <span className="text-xs text-ink-3">{flagged.length} barang</span>
          </div>
          <ListGroup label="Perlu tindakan">
            {need.map((n) => (
              <Row key={n.id} title={n.title} sub={needSub(n)} right={<span className={n.tone}>{n.list.length}</span>} onClick={() => navigate(`/stok?filter=${n.filter}`)} />
            ))}
          </ListGroup>
        </section>
      )}

      <ListGroup label="Lainnya">
        <Row title="Dasbor insight" sub="Penjualan per kategori dan barang berisiko" chip={USE_MOCK ? <StatusChip tone="muted">Data simulasi</StatusChip> : null} onClick={() => navigate('/dasbor')} />
      </ListGroup>
    </div>
  );
}

// large = desktop card: taller bars, every bar labelled (Figma D5).
function Chart({ days, large = false }) {
  const max = Math.max(...days.map((d) => d.total), 1);
  return (
    <ul aria-label="Penjualan per hari" className={`flex items-end pt-5 ${large ? 'mt-4 h-60 gap-6' : 'h-36 gap-2'}`}>
      {days.map((d, i) => {
        const last = i === days.length - 1;
        return (
          <li key={d.date} aria-label={`${dayLong(d.date)}: ${rupiah(d.total)}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            {(last || large) && <span className={`font-semibold ${large ? 'text-xs' : 'text-[11px]'}`}>{num(d.total)}</span>}
            <span className={`w-full rounded-t-md ${large ? 'max-w-[72px]' : ''} ${last ? 'bg-daun' : 'bg-line'}`} style={{ height: `${Math.max((d.total / max) * 100, d.total ? 6 : 2)}%` }} />
            <span className={`${large ? 'text-xs' : 'text-[11px]'} ${last ? 'font-semibold' : 'text-ink-3'}`}>{weekdayShort(d.date)}</span>
          </li>
        );
      })}
    </ul>
  );
}
