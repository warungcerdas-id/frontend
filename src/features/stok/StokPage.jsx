import { useCallback, useEffect, useState } from 'react';
import { navigate } from '../../app/router.jsx';
import { Chips, ListGroup, ListSkeleton, Message, Row, StatusChip } from '../../components/ui/Bits.jsx';
import { OfflineIcon, SearchIcon } from '../../components/ui/icons.jsx';
import { darkAction, FilterBar, outlineAction, TabHeader, TabPage } from '../../components/ui/Page.jsx';
import Table from '../../components/ui/Table.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { dateShort } from '../../lib/dates.js';
import { num } from '../../lib/format.js';
import { errorText } from '../../lib/messages.js';
import { useLoad } from '../../lib/useLoad.js';
import { api } from '../../services/index.js';
import { getSettings } from '../../services/settings.js';
import { useIsDesktop } from '../../lib/useMedia.js';
import { withQuery } from '../../app/routing.js';
import { StokDetailPanel } from './StokDetailPage.jsx';
import { chipText, countFilters, filterRows, STATUS_TONE, stockRows } from './lib/status.js';

const FROM_QUERY = { menipis: 'low', hampir: 'near', kedaluwarsa: 'expired', belum: 'unrecorded' };

export async function loadStockRows() {
  const { expDays } = getSettings();
  const [products, batches] = await Promise.all([api.products.list(), api.batches.list({ expDays })]);
  return stockRows(products, batches);
}

const stockColumns = [
  { id: 'name', label: 'Barang', render: (r) => r.product.name },
  { id: 'stock', label: 'Stok', align: 'right', render: (r) => `${num(r.product.stock)} ${r.product.unit}` },
  { id: 'status', label: 'Status', render: (r) => <StatusChip tone={STATUS_TONE[r.primary]}>{chipText(r)}</StatusChip> },
  { id: 'exp', label: 'EXP terdekat', render: (r) => (r.nearestExp ? dateShort(r.nearestExp) : '-') },
];

export default function StokPage({ query }) {
  const toast = useToast();
  const { status, data, error, reload } = useLoad(loadStockRows, []);
  const [filter, setFilter] = useState(FROM_QUERY[query.filter] ?? 'all');
  const [term, setTerm] = useState('');
  const rows = data ?? [];
  const counts = countFilters(rows);

  useEffect(() => {
    if (status === 'stale') toast.show({ icon: OfflineIcon, title: 'Koneksi terputus', text: 'Stok bisa belum yang terbaru.', actionLabel: 'Muat ulang', onAction: reload });
  }, [status, toast, reload]);

  const chips = [
    { id: 'all', label: 'Semua', count: counts.all },
    { id: 'low', label: 'Stok menipis', count: counts.low },
    { id: 'near', label: 'Hampir kedaluwarsa', count: counts.near },
    { id: 'expired', label: 'Kedaluwarsa', count: counts.expired },
    { id: 'unrecorded', label: 'Belum dicatat', count: counts.unrecorded },
  ];
  const visible = filterRows(rows, filter, term);
  // Desktop: the selected product opens in a side panel (?pilih=id) instead of its own page.
  const desktop = useIsDesktop();
  const selected = desktop ? query.pilih : undefined;
  const open = (id) => (desktop ? navigate(withQuery('/stok', { pilih: id })) : navigate(`/stok/${id}`));
  const close = useCallback(() => navigate('/stok', { replace: true }), []);
  const noStock = rows.every((r) => r.product.stock === 0 && !r.flags.unrecorded);

  let content;
  if (status === 'loading') content = <ListSkeleton label="Memuat stok" />;
  else if (status === 'error') content = <Message title="Stok belum bisa dimuat" text={errorText(error, 'Coba muat ulang sebentar lagi.')} actionLabel="Muat ulang" onAction={reload} />;
  else if (noStock) content = <Message title="Belum ada stok tercatat" text="Catat barang dari nota sales atau belanja sendiri. Saldo akan muncul di sini." actionLabel="Catat stok masuk" onAction={() => navigate('/stok/masuk')} />;
  else {
    content = (
      <>
        {visible.length > 0 ? (
          <>
            <div className="lg:hidden">
              <ListGroup label="Saldo stok">
                {visible.map((r) => (
                  <Row key={r.product.id} title={r.product.name} sub={`${num(r.product.stock)} ${r.product.unit}`}
                    chip={<StatusChip tone={STATUS_TONE[r.primary]}>{chipText(r)}</StatusChip>}
                    onClick={() => navigate(`/stok/${r.product.id}`)} />
                ))}
              </ListGroup>
            </div>
            <Table label="Saldo stok" columns={stockColumns} rows={visible} rowKey={(r) => r.product.id}
              selectedKey={selected} onRowClick={(r) => open(r.product.id)} />
          </>
        ) : (
          <Message title={term ? `“${term.trim()}” tidak ada di stok` : 'Tidak ada barang di sini'} text="Pilih Semua untuk melihat seluruh barang." actionLabel="Lihat semua" onAction={() => { setFilter('all'); setTerm(''); }} />
        )}
        <div className="lg:hidden">
          <ListGroup label="Alat bantu">
            <Row title="Cek stok fisik" sub="Cocokkan catatan dengan isi rak" onClick={() => navigate('/stok/cek')} />
          </ListGroup>
        </div>
      </>
    );
  }

  return (
    <div className={selected ? 'lg:pr-[440px]' : ''}>
    <TabPage>
      <TabHeader title="Stok" sub="Saldo stok dan tanggal kedaluwarsa" action={(
        <div className="flex gap-2">
          <button type="button" onClick={() => navigate('/stok/cek')} className={`${outlineAction} hidden lg:inline-flex`}>Cek stok fisik</button>
          <button type="button" onClick={() => navigate('/stok/masuk')} className={darkAction}>Stok masuk</button>
        </div>
      )} />
      <FilterBar>
        <label className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-daun lg:w-[300px] lg:shrink-0">
          <SearchIcon className="size-5 text-ink-3" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} type="search" aria-label="Cari barang" placeholder="Cari barang"
            className="w-full bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
        </label>
        {status !== 'loading' && status !== 'error' && !noStock && <Chips items={chips} active={filter} onSelect={setFilter} label="Saring stok" />}
      </FilterBar>
      {content}
    </TabPage>
    {selected && <StokDetailPanel id={selected} onClose={close} onChanged={reload} />}
    </div>
  );
}
