import { useEffect, useRef, useState } from 'react';
import { setFlash } from '../../app/flash.js';
import { navigate } from '../../app/router.jsx';
import { withQuery } from '../../app/routing.js';
import Button from '../../components/ui/Button.jsx';
import { ListGroup, ListSkeleton, Message, PickerSheet, Row, StatusChip } from '../../components/ui/Bits.jsx';
import { Notice } from '../../components/ui/Form.jsx';
import { AlertIcon, CameraIcon, CheckIcon } from '../../components/ui/icons.jsx';
import { TabHeader, TabPage } from '../../components/ui/Page.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { num } from '../../lib/format.js';
import { errorText } from '../../lib/messages.js';
import { useLoad } from '../../lib/useLoad.js';
import { api } from '../../services/index.js';
import { findProduct, KNOWN_SKUS } from '../../services/scanService.js';
import { getScanLinks, saveScanLink } from '../../services/settings.js';
import { appendToCart } from '../kasir/lib/cartStorage.js';

/**
 * AI tab: count packaged goods from one photo (YOLOv11s detector, beta).
 * The result is only a suggestion. Nothing is saved here: the owner either opens Stok masuk with the amount
 * filled in (goods arrived) or puts the items in the Kasir cart (goods sold) and saves there.
 */
export default function ScanPage() {
  const catalog = useLoad(() => api.products.list(), []);

  // Wake the sleeping Space (can take 20-30 s) while the owner frames the photo.
  useEffect(() => { api.scan.wake(); }, []);

  if (catalog.status === 'loading') {
    return <TabPage narrow><Header /><ListSkeleton rows={3} label="Memuat produk" /></TabPage>;
  }
  if (catalog.status === 'error') {
    return (
      <TabPage narrow>
        <Header />
        <Message title="Produk belum bisa dimuat" text={errorText(catalog.error)} actionLabel="Muat ulang" onAction={catalog.reload} />
      </TabPage>
    );
  }
  return <Scanner products={catalog.data} />;
}

function Header() {
  return <TabHeader title="Hitung dari foto" action={<StatusChip tone="warn">Beta</StatusChip>} />;
}

function Scanner({ products }) {
  const toast = useToast();
  const input = useRef(null);
  const [state, setState] = useState({ status: 'idle' }); // idle | reading | done | error
  const [links, setLinks] = useState(getScanLinks);
  const [sheet, setSheet] = useState(null); // { kind: 'actions' | 'link', sku }

  async function read(file) {
    if (!file) return;
    setSheet(null);
    setState({ status: 'reading' });
    try {
      const result = await api.scan.detect(file);
      setState({ status: 'done', ...result });
    } catch (err) {
      setState({ status: 'error', message: errorText(err, 'Foto belum bisa dibaca. Coba lagi, atau catat manual lewat Stok masuk.') });
    }
  }

  const pickPhoto = () => input.current.click();
  const items = state.status === 'done' ? state.items.map((i) => ({ ...i, product: findProduct(i, products, links) })) : [];
  const active = sheet && items.find((i) => i.sku === sheet.sku);
  const matched = items.filter((i) => i.product);

  // Sold: add to the saved Kasir cart, then open Kasir. Kasir checks prices and stock when saving.
  function sell(list) {
    if (!appendToCart(list.map((i) => ({ product: i.product, qty: i.amount })))) {
      toast.show({ icon: AlertIcon, title: 'Keranjang belum bisa diisi', text: 'Penyimpanan perangkat penuh atau diblokir. Masukkan barang lewat Kasir.' });
      return;
    }
    setFlash({ title: `${list.length} barang masuk keranjang`, text: 'Dari foto. Periksa jumlahnya, lalu simpan transaksi.' });
    navigate('/');
  }

  function link(item, productId) {
    const product = products.find((p) => String(p.id) === String(productId));
    setLinks((l) => ({ ...l, [item.sku]: String(productId) }));
    setSheet(null);
    if (saveScanLink(item.sku, productId)) {
      toast.show({ icon: CheckIcon, title: `${item.name} terhubung`, text: `Foto berikutnya langsung dicocokkan ke ${product?.name}.` });
    } else {
      toast.show({ icon: AlertIcon, title: `${item.name} terhubung untuk sementara`, text: 'Penyimpanan perangkat penuh atau diblokir, jadi pilihan ini hilang saat aplikasi ditutup.' });
    }
  }

  return (
    <TabPage narrow>
      <Header />
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { read(e.target.files?.[0]); e.target.value = ''; }} />

      {state.status === 'idle' && (
        <>
          <p className="text-[15px] text-ink-2">Foto barang di rak atau di meja. AI menghitung jumlah per barang.</p>
          <Button onClick={pickPhoto}><CameraIcon className="size-5" />Ambil atau pilih foto</Button>
          <Limits />
        </>
      )}

      {state.status === 'reading' && (
        <>
          <p role="status" className="text-[15px] text-ink-2">Membaca foto… Pertama kali bisa sampai 30 detik.</p>
          <Button busy busyLabel="Membaca…" disabled>Membaca</Button>
        </>
      )}

      {state.status === 'error' && (
        <>
          <Notice tone="danger">{state.message}</Notice>
          <Button onClick={pickPhoto}>Coba foto lagi</Button>
          <Button variant="outline" onClick={() => navigate('/stok/masuk')}>Catat manual</Button>
        </>
      )}

      {state.status === 'done' && (
        <>
          {state.image && <img src={state.image} alt="Foto dengan kotak deteksi" className="max-h-80 w-full rounded-[14px] bg-surface object-contain" />}
          {!items.length ? (
            <Notice tone="warn">Produk tidak terdeteksi. Coba foto ulang dengan pencahayaan lebih jelas, atau catat manual lewat Stok masuk.</Notice>
          ) : (
            <>
              <h2 className="pt-1 text-[13px] font-semibold">{num(state.total)} barang terdeteksi</h2>
              <ListGroup label="Hasil foto">
                {items.map((i) => (
                  <Row key={i.sku} title={i.name}
                    sub={i.product ? `${i.product.name} · tercatat ${num(i.product.stock)} ${i.product.unit}` : 'Belum terhubung ke produk'}
                    chip={i.product ? null : <StatusChip tone="warn">Hubungkan</StatusChip>}
                    right={num(i.amount)} rightSub="di foto"
                    onClick={() => setSheet({ kind: i.product ? 'actions' : 'link', sku: i.sku })} />
                ))}
              </ListGroup>
              <p className="text-xs text-ink-3">Hasil foto hanya saran. Ketuk barang untuk mencatat stok masuk atau menghubungkannya ke produk.</p>
              {matched.length > 0 && (
                <>
                  <Button onClick={() => sell(matched)}>Masukkan {matched.length} barang ke keranjang</Button>
                  {matched.length < items.length && <p className="text-xs text-ink-3">Barang yang belum terhubung tidak ikut masuk keranjang.</p>}
                </>
              )}
            </>
          )}
          <Button variant="outline" onClick={pickPhoto}><CameraIcon className="size-5" />Foto lain</Button>
        </>
      )}

      {active && sheet.kind === 'actions' && (
        <Sheet label={active.name} onClose={() => setSheet(null)}>
          <h2 className="text-[17px] font-semibold">{active.name}</h2>
          <p className="mt-1 mb-3 text-[13px] text-ink-2">
            Di foto {num(active.amount)}. {active.product.name} tercatat {num(active.product.stock)} {active.product.unit}.
          </p>
          <div className="space-y-2">
            <Button onClick={() => navigate(withQuery('/stok/masuk', { produk: active.product.id, jumlah: String(active.amount) }))}>
              Catat stok masuk {num(active.amount)} {active.product.unit}
            </Button>
            <Button variant="outline" onClick={() => sell([active])}>Masukkan ke keranjang Kasir</Button>
            <Button variant="outline" onClick={() => setSheet({ kind: 'link', sku: active.sku })}>Ganti produk</Button>
            <Button variant="outline" onClick={() => setSheet(null)}>Tutup</Button>
          </div>
        </Sheet>
      )}
      {active && sheet.kind === 'link' && (
        <PickerSheet title={`Hubungkan ${active.name}`} value={active.product?.id} onClose={() => setSheet(null)}
          options={[...products].sort((a, b) => a.name.localeCompare(b.name, 'id'))
            .map((p) => ({ value: p.id, label: p.name, sub: `Tercatat ${num(p.stock)} ${p.unit}` }))}
          onPick={(id) => link(active, id)} />
      )}
    </TabPage>
  );
}

function Limits() {
  return (
    <div className="rounded-xl bg-sunken p-3 text-[13px] text-ink-2">
      <p>Masih beta. Baru mengenali {KNOWN_SKUS.length} barang:</p>
      <p className="mt-1 text-ink">{KNOWN_SKUS.map((s) => s.name).join(', ')}.</p>
      <p className="mt-1">Kamu selalu memeriksa dulu sebelum stok dicatat.</p>
    </div>
  );
}
