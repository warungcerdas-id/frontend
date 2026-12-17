import { useEffect, useState } from 'react';
import { navigate, useLocation } from '../../app/router.jsx';
import { takeFlash } from '../../app/flash.js';
import { OfflineIcon, SearchIcon, CheckIcon } from '../../components/ui/icons.jsx';
import { Chips, ListGroup, ListSkeleton, Message, Row, StatusChip } from '../../components/ui/Bits.jsx';
import { darkAction, TabHeader, TabPage } from '../../components/ui/Page.jsx';
import Table from '../../components/ui/Table.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { rupiah } from '../../lib/format.js';
import { useLoad } from '../../lib/useLoad.js';
import { api } from '../../services/index.js';

export default function ProdukPage() {
  const toast = useToast();
  const { status, data, reload } = useLoad(() => api.products.list(), []);
  const [term, setTerm] = useState('');
  const [chip, setChip] = useState(null);
  const [flash] = useState(takeFlash); // dibaca sekali saat halaman dibuka
  const products = data ?? [];

  useEffect(() => {
    if (flash) toast.show({ icon: CheckIcon, title: flash.title, text: flash.text });
  }, [flash, toast]);

  useEffect(() => {
    if (status === 'stale') toast.show({ icon: OfflineIcon, title: 'Koneksi terputus', text: 'Daftar bisa belum yang terbaru.', actionLabel: 'Muat ulang', onAction: reload });
  }, [status, toast, reload]);

  const favorites = products.filter((p) => p.isFavorite);
  const categories = [...new Set(products.map((p) => p.category))];
  const active = chip ?? (favorites.length ? 'favorit' : 'semua');
  const chips = [
    { id: 'semua', label: 'Semua', count: products.length },
    { id: 'favorit', label: 'Favorit', count: favorites.length },
    ...categories.map((c) => ({ id: `cat:${c}`, label: c })),
  ];
  const query = term.trim().toLowerCase();
  const visible = query
    ? products.filter((p) => p.name.toLowerCase().includes(query))
    : products.filter((p) => active === 'semua' || (active === 'favorit' ? p.isFavorite : `cat:${p.category}` === active));
  const add = (name = '') => navigate(name ? `/produk/baru?nama=${encodeURIComponent(name)}` : '/produk/baru');

  let content;
  if (status === 'loading') content = <ListSkeleton label="Memuat produk" />;
  else if (status === 'error') content = <Message title="Produk belum bisa dimuat" text="Periksa sinyal, lalu muat ulang. Pencatatan di Kasir tidak terpengaruh." actionLabel="Muat ulang" onAction={reload} />;
  else if (!products.length) content = <Message title="Belum ada produk" text="Tambah 5 sampai 10 barang yang paling sering dibeli dulu. Sisanya bisa menyusul." actionLabel="Tambah produk pertama" onAction={() => add()} />;
  else if (query && !visible.length) content = <Message title={`“${term.trim()}” belum ada`} text="Tambahkan supaya bisa dijual dari Kasir." actionLabel={`Tambah “${term.trim()}”`} onAction={() => add(term.trim())} />;
  else if (!visible.length) content = <Message title="Belum ada favorit" text="Pilih Semua untuk melihat seluruh produk." actionLabel="Lihat semua" onAction={() => setChip('semua')} />;
  else {
    content = (
      <>
        <div className="lg:hidden">
          <ListGroup label="Daftar produk">
            {visible.map((p) => (
              <Row key={p.id} title={p.name} sub={`${rupiah(p.price)} /${p.unit}, ${p.category}`}
                chip={flash?.highlightId === p.id ? <StatusChip tone="ok">Baru</StatusChip> : null}
                onClick={() => navigate(`/produk/${p.id}`)} />
            ))}
          </ListGroup>
        </div>
        <Table label="Daftar produk" rows={visible} rowKey={(p) => p.id} onRowClick={(p) => navigate(`/produk/${p.id}`)}
          columns={[
            { id: 'name', label: 'Nama', render: (p) => <span className="flex items-center gap-2">{p.name}{flash?.highlightId === p.id && <StatusChip tone="ok">Baru</StatusChip>}</span> },
            { id: 'category', label: 'Kategori', render: (p) => p.category },
            { id: 'unit', label: 'Satuan', render: (p) => p.unit },
            { id: 'price', label: 'Harga jual', align: 'right', render: (p) => rupiah(p.price) },
            { id: 'fav', label: 'Favorit', render: (p) => (p.isFavorite ? 'Ya' : '-') },
          ]} />
      </>
    );
  }

  return (
    <TabPage>
      <TabHeader title="Produk" action={<button type="button" onClick={() => add()} className={darkAction}>Tambah</button>} />
      <label className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-daun">
        <SearchIcon className="size-5 text-ink-3" />
        <input value={term} onChange={(e) => setTerm(e.target.value)} type="search" aria-label="Cari produk" placeholder="Cari produk"
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      </label>
      {!query && status !== 'loading' && status !== 'error' && products.length > 0 && <Chips items={chips} active={active} onSelect={setChip} label="Kelompok produk" />}
      {content}
    </TabPage>
  );
}
