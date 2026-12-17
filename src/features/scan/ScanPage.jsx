import { useEffect, useRef, useState } from 'react';
import { setFlash } from '../../app/flash.js';
import { navigate } from '../../app/router.jsx';
import { withQuery } from '../../app/routing.js';
import Button from '../../components/ui/Button.jsx';
import { ListGroup, ListSkeleton, Message, PickerSheet, Row, StatusChip } from '../../components/ui/Bits.jsx';
import { Notice } from '../../components/ui/Form.jsx';
import { AlertIcon, CameraIcon, CartIcon, CheckIcon, ImageIcon } from '../../components/ui/icons.jsx';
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
import { usePhoto } from './usePhoto.jsx';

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
  const [state, setState] = useState({ status: 'idle' }); // idle | reading | done | error
  const [links, setLinks] = useState(getScanLinks);
  const [sheet, setSheet] = useState(null); // { kind: 'actions' | 'link', sku }

  // Local preview of the chosen photo: shown under the scan line while the AI reads it.
  const preview = useRef(null);
  useEffect(() => () => preview.current && URL.revokeObjectURL(preview.current), []);

  async function read(file) {
    if (!file) return;
    setSheet(null);
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = file.type?.startsWith('image/') ? URL.createObjectURL(file) : null;
    setState({ status: 'reading', preview: preview.current });
    try {
      const result = await api.scan.detect(file);
      setState({ status: 'done', preview: preview.current, ...result });
    } catch (err) {
      setState({ status: 'error', message: errorText(err, 'Foto belum bisa dibaca. Coba lagi, atau catat manual lewat Stok masuk.') });
    }
  }

  const photo = usePhoto(read);
  const pickPhoto = photo.take;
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
    <TabPage>
      <div className="space-y-3 lg:mx-auto lg:max-w-[1120px] lg:space-y-6">
        <Header />
        {photo.nodes}

        {state.status === 'idle' && (
          <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
            <section className="rounded-[20px] border border-hairline bg-surface p-4 lg:p-6"
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); read(e.dataTransfer.files?.[0]); }}>
              <Viewfinder />
              <h2 className="mt-4 text-[20px]/[26px] font-semibold tracking-[-0.01em] lg:text-[24px]/[30px]">Foto barang, AI yang menghitung</h2>
              <p className="mt-1 text-[15px] text-ink-2">Foto barang di rak atau di meja. Jumlah tiap barang muncul dalam beberapa detik.</p>
              <div className="mt-4 space-y-2">
                <Button onClick={photo.take} className="min-h-14 text-base"><CameraIcon className="size-5" />Ambil foto</Button>
                <Button variant="outline" onClick={photo.pick}><ImageIcon className="size-5" />Pilih dari galeri</Button>
              </div>
              <p className="mt-2 hidden text-center text-xs text-ink-3 lg:block">Bisa juga seret foto ke kotak ini.</p>
            </section>
            <div className="space-y-3">
              <Steps />
              <Limits />
            </div>
          </div>
        )}

        {state.status === 'reading' && (
          <section className="mx-auto max-w-xl rounded-[20px] border border-hairline bg-surface p-4 lg:p-6">
            <Viewfinder photo={state.preview} scanning />
            <p role="status" className="mt-4 text-[17px] font-semibold">Membaca foto…</p>
            <p className="mt-1 text-[13px] text-ink-2">AI sedang menghitung barang. Pertama kali bisa sampai 30 detik.</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sunken"><div className="h-full w-1/3 animate-slide rounded-full bg-kunyit" /></div>
          </section>
        )}

        {state.status === 'error' && (
          <section className="mx-auto max-w-xl space-y-3">
            <Notice tone="danger">{state.message}</Notice>
            <Button onClick={pickPhoto}>Coba foto lagi</Button>
            <Button variant="outline" onClick={() => navigate('/stok/masuk')}>Catat manual</Button>
          </section>
        )}

        {state.status === 'done' && (
          <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
            <figure className="overflow-hidden rounded-[20px] border border-hairline bg-surface lg:sticky lg:top-7">
              {state.image
                ? <img src={state.image} alt="Foto dengan kotak deteksi" className="max-h-80 w-full bg-sunken object-contain lg:max-h-[560px]" />
                : state.preview && <img src={state.preview} alt="Foto yang dibaca" className="max-h-80 w-full bg-sunken object-contain lg:max-h-[560px]" />}
              <figcaption className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-[13px] text-ink-2">{state.image ? 'Kotak hijau = barang yang dikenali' : 'Foto yang dibaca'}</span>
                <button type="button" onClick={pickPhoto} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-[13px] font-semibold">
                  <CameraIcon className="size-4" />Foto lain
                </button>
              </figcaption>
            </figure>
            <div className="space-y-3">
              {!items.length ? (
                <>
                  <Notice tone="warn">Produk tidak terdeteksi. Coba foto ulang dengan pencahayaan lebih jelas, atau catat manual lewat Stok masuk.</Notice>
                  <Button variant="outline" onClick={() => navigate('/stok/masuk')}>Catat manual</Button>
                </>
              ) : (
                <>
                  <div className="flex items-end justify-between gap-3 rounded-[20px] bg-daun-tint p-4">
                    <div>
                      <p className="text-[13px] font-medium text-daun">Hasil foto</p>
                      <h2 className="text-[22px]/[28px] font-semibold tracking-[-0.01em]">{num(state.total)} barang terdeteksi</h2>
                    </div>
                    <p className="text-right text-[13px] text-ink-2">{items.length} jenis</p>
                  </div>
                  <ListGroup label="Hasil foto">
                    {items.map((i) => (
                      <Row key={i.sku} title={i.name}
                        sub={i.product ? `${i.product.name} · tercatat ${num(i.product.stock)} ${i.product.unit}` : 'Belum terhubung ke produk'}
                        chip={i.product ? null : <StatusChip tone="warn">Hubungkan</StatusChip>}
                        right={num(i.amount)} rightSub="di foto"
                        onClick={() => setSheet({ kind: i.product ? 'actions' : 'link', sku: i.sku })} />
                    ))}
                  </ListGroup>
                  <Notice tone="warn">Hasil foto hanya saran. Ketuk barang untuk mencatat stok masuk atau menghubungkannya ke produk.</Notice>
                  {matched.length > 0 && (
                    <>
                      <Button onClick={() => sell(matched)}><CartIcon className="size-5" />Masukkan {matched.length} barang ke keranjang</Button>
                      {matched.length < items.length && <p className="text-xs text-ink-3">Barang yang belum terhubung tidak ikut masuk keranjang.</p>}
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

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

/** Camera frame. Idle: a sample of what the AI marks. Reading: the chosen photo under a moving scan line. */
function Viewfinder({ photo, scanning = false }) {
  const corner = 'absolute size-7 border-kunyit';
  return (
    <div aria-hidden="true" className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-sunken">
      {photo ? <img src={photo} alt="" className="absolute inset-0 size-full object-cover" /> : <SampleShelf />}
      <span className={`${corner} top-3 left-3 rounded-tl-lg border-t-4 border-l-4`} />
      <span className={`${corner} top-3 right-3 rounded-tr-lg border-t-4 border-r-4`} />
      <span className={`${corner} bottom-3 left-3 rounded-bl-lg border-b-4 border-l-4`} />
      <span className={`${corner} right-3 bottom-3 rounded-br-lg border-r-4 border-b-4`} />
      {scanning && <span className="absolute inset-x-4 h-1 animate-scan rounded-full bg-kunyit shadow-[0_0_16px_4px] shadow-kunyit/60" />}
    </div>
  );
}

// Illustration only: a shelf of packs with the green boxes and counts the real result uses.
function Bottle({ cap, label }) {
  return (
    <span className="flex h-full w-full flex-col items-center">
      <span className={`h-[9%] w-[34%] rounded-t-sm ${cap}`} />
      <span className="h-[8%] w-[50%] rounded-t-lg bg-surface" />
      <span className="relative w-full flex-1 rounded-xl bg-surface">
        <span className={`absolute inset-x-0 top-[30%] h-[30%] ${label}`} />
      </span>
    </span>
  );
}
const SAMPLE = [
  { label: 'Aqua 3', box: 'left-[8%] top-[18%] h-[60%] w-[30%]', items: Array.from({ length: 3 }, () => <Bottle cap="bg-daun" label="bg-daun-tint" />) },
  { label: 'Indomie 2', box: 'left-[42%] top-[44%] h-[34%] w-[28%]', items: Array.from({ length: 2 }, () => (
    <span className="relative h-full w-full rounded-md bg-kunyit"><span className="absolute inset-x-[12%] top-[38%] h-[24%] rounded-sm bg-danger/80" /></span>
  )) },
  { label: 'Teh Pucuk 1', box: 'left-[71%] top-[24%] h-[54%] w-[16%]', items: [<Bottle cap="bg-ink-3" label="bg-warn-bg" />] },
];
function SampleShelf() {
  return (
    <>
      <span className="absolute inset-x-[5%] top-[78%] h-[3%] rounded-full bg-line" />
      {SAMPLE.map((s) => (
        <span key={s.label} className={`absolute flex gap-[6%] rounded-lg border-2 border-daun p-[3%] ${s.box}`}>
          {s.items.map((item, k) => <span key={k} className="flex flex-1 items-end">{item}</span>)}
          <span className="absolute -top-3 left-1 rounded-md bg-daun px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white">{s.label}</span>
        </span>
      ))}
      <span className="absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-ink-2">Contoh hasil</span>
    </>
  );
}

const STEPS = [
  { title: 'Foto barangnya', text: 'Label menghadap kamera, cahaya terang, tidak buram.' },
  { title: 'AI menghitung', text: 'Jumlah tiap barang muncul, lengkap dengan kotak di foto.' },
  { title: 'Kamu periksa', text: 'Lalu catat sebagai stok masuk, atau masukkan ke keranjang Kasir.' },
];
function Steps() {
  return (
    <section className="rounded-[20px] border border-hairline bg-surface p-4 lg:p-5">
      <h2 className="text-[15px] font-semibold">Cara pakai</h2>
      <ol className="mt-3 space-y-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-white">{i + 1}</span>
            <span>
              <span className="block text-[15px] font-semibold">{s.title}</span>
              <span className="block text-[13px] text-ink-2">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Limits() {
  return (
    <section role="note" className="rounded-[20px] border border-warn/25 bg-warn-bg p-4 text-warn lg:p-5">
      <p className="flex items-center gap-2 text-[15px] font-semibold">
        <AlertIcon className="size-5 shrink-0" />Masih beta. Baru mengenali {KNOWN_SKUS.length} barang:
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {KNOWN_SKUS.map((s) => <li key={s.name} className="rounded-full bg-surface px-2.5 py-1 text-[13px] font-medium text-ink">{s.name}</li>)}
      </ul>
      <p className="mt-3 text-[13px] font-medium">Kamu selalu memeriksa dulu sebelum stok dicatat.</p>
    </section>
  );
}
