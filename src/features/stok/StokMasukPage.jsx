import { useEffect, useMemo, useRef, useState } from 'react';
import { navigate } from '../../app/router.jsx';
import Button from '../../components/ui/Button.jsx';
import DatePickerSheet from '../../components/ui/DatePickerSheet.jsx';
import { ListGroup, ListSkeleton, Message, PickerSheet, Row, StatusChip } from '../../components/ui/Bits.jsx';
import { Notice, PickerField, TextField } from '../../components/ui/Form.jsx';
import { AlertIcon, CameraIcon, SearchIcon } from '../../components/ui/icons.jsx';
import { BottomBar, SubHeader, SubPage } from '../../components/ui/Page.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { dateShort, expStatusOf, todayIso } from '../../lib/dates.js';
import { num, rupiah } from '../../lib/format.js';
import { errorText, outcomeUnknown } from '../../lib/messages.js';
import { hasMaxTwoDecimals, moneyInput, parseMoney, parseQty } from '../../lib/parse.js';
import { useLoad } from '../../lib/useLoad.js';
import { api } from '../../services/index.js';
import { getSettings } from '../../services/settings.js';
import ScanSheet from '../scan/ScanSheet.jsx';
import { STATUS_LABEL, STATUS_TONE } from './lib/status.js';

const WHOLE_ONLY = (unit) => !['kg', 'gram', 'liter'].includes(unit);
const round = (n) => Math.round(n * 100) / 100;
const STATUS_OF = { expired: 'expired', near_exp: 'near', unrecorded: 'unrecorded', safe: 'safe' };
let nextBatchKey = 1;
const newBatch = (qty = '') => ({ key: nextBatchKey++, qty, date: null, saved: false });

/** Periksa semua batch. Kembalikan { price?: pesan, batches: { [key]: pesan } }. */
export function validateIntake({ price, batches, unit }) {
  const errors = { batches: {} };
  if (String(price).trim() !== '' && !(parseMoney(price) >= 0)) errors.price = 'Harga beli tidak boleh minus.';
  for (const b of batches) {
    const q = parseQty(b.qty);
    if (b.saved) continue;
    if (!(q > 0)) errors.batches[b.key] = 'Jumlah harus lebih dari 0.';
    else if (!hasMaxTwoDecimals(q)) errors.batches[b.key] = 'Maksimal 2 angka di belakang koma.';
    else if (WHOLE_ONLY(unit) && !Number.isInteger(q)) errors.batches[b.key] = `Jumlah ${unit} harus bilangan bulat.`;
  }
  return errors;
}
const hasErrors = (e) => Boolean(e.price) || Object.keys(e.batches).length > 0;

export default function StokMasukPage({ query }) {
  const { status, data, error, reload } = useLoad(async () => {
    const [products, ins] = await Promise.all([api.products.list(), api.recap.mutations({ type: 'IN' }).catch(() => [])]);
    const counts = new Map();
    for (const m of ins) counts.set(String(m.productId), (counts.get(String(m.productId)) ?? 0) + 1);
    const often = [...products].sort((a, b) => (counts.get(String(b.id)) ?? 0) - (counts.get(String(a.id)) ?? 0)).filter((p) => counts.has(String(p.id))).slice(0, 4);
    return { products, often: often.length ? often : products.filter((p) => p.isFavorite).slice(0, 4) };
  }, []);
  const [chosen, setChosen] = useState(query.produk ? { id: query.produk, qty: query.jumlah ?? '' } : null);
  const [done, setDone] = useState(null);

  if (status === 'loading') return <SubPage><SubHeader title="Stok masuk" back="/stok" /><ListSkeleton rows={5} label="Memuat produk" /></SubPage>;
  if (status === 'error') {
    return <SubPage><SubHeader title="Stok masuk" back="/stok" /><Message title="Produk belum bisa dimuat" text={errorText(error)} actionLabel="Muat ulang" onAction={reload} /></SubPage>;
  }
  if (done) {
    return <Done result={done} onAnother={() => { setDone(null); setChosen(null); reload(); }} />;
  }
  const product = chosen && data.products.find((p) => String(p.id) === String(chosen.id));
  if (!product) return <Picker products={data.products} often={data.often} onChoose={(p, qty = '') => setChosen({ id: p.id, qty })} />;
  return <Form key={product.id} product={product} products={data.products} initialQty={chosen.qty} onChangeProduct={() => setChosen(null)} onDone={setDone} />;
}

function Picker({ products, often, onChoose }) {
  const [term, setTerm] = useState('');
  const [scanning, setScanning] = useState(false);
  const query = term.trim().toLowerCase();
  const found = query ? products.filter((p) => p.name.toLowerCase().includes(query)) : often;
  return (
    <SubPage>
      <SubHeader title="Stok masuk" back="/stok" />
      <label className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-daun">
        <SearchIcon className="size-5 text-ink-3" />
        <input value={term} onChange={(e) => setTerm(e.target.value)} type="search" aria-label="Cari produk yang datang" placeholder="Cari produk yang datang"
          className="w-full bg-transparent text-[15px] outline-none placeholder:text-ink-3" />
      </label>
      <h2 className="pt-1 text-[13px] font-semibold">{query ? 'Hasil pencarian' : 'Sering masuk'}</h2>
      {found.length ? (
        <ListGroup label={query ? 'Hasil pencarian' : 'Sering masuk'}>
          {found.map((p) => <Row key={p.id} title={p.name} sub={`Sisa ${num(p.stock)} ${p.unit}`} onClick={() => onChoose(p)} />)}
        </ListGroup>
      ) : <p className="text-[13px] text-ink-3">{query ? `“${term.trim()}” belum ada di katalog.` : 'Belum ada barang. Cari namanya di atas.'}</p>}
      <Button variant="outline" onClick={() => setScanning(true)}><CameraIcon className="size-5" />Hitung dari foto</Button>
      <Button variant="outline" onClick={() => navigate(query ? `/produk/baru?nama=${encodeURIComponent(term.trim())}` : '/produk/baru')}>Tambah produk baru</Button>
      {scanning && <ScanSheet mode="pick" products={products} onClose={() => setScanning(false)} onUse={([item]) => { setScanning(false); onChoose(item.product, String(item.amount)); }} />}
    </SubPage>
  );
}

function Form({ product, products, initialQty, onChangeProduct, onDone }) {
  const toast = useToast();
  const { expDays } = getSettings();
  const [price, setPrice] = useState('');
  const [batches, setBatches] = useState(() => [newBatch(initialQty)]);
  const [errors, setErrors] = useState({ batches: {} });
  const [picking, setPicking] = useState(null); // key batch yang sedang memilih tanggal
  const [changing, setChanging] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const stockBefore = useRef(product.stock);

  // Isi harga beli dari batch terakhir bila ada. Gagal memuat tidak masalah.
  useEffect(() => {
    let live = true;
    api.products.get(product.id).then((p) => {
      const last = [...p.batches].sort((a, b) => b.id - a.id).find((b) => b.buyPrice > 0);
      if (live && last) setPrice((cur) => (cur === '' ? moneyInput(String(last.buyPrice)) : cur));
    }).catch(() => {});
    return () => { live = false; };
  }, [product.id]);

  const patch = (key, change) => setBatches((list) => list.map((b) => (b.key === key ? { ...b, ...change } : b)));
  const totalQty = round(batches.reduce((s, b) => s + (parseQty(b.qty) > 0 ? parseQty(b.qty) : 0), 0));
  const unitPrice = Math.max(parseMoney(price) || 0, 0);
  const invalid = hasErrors(errors);

  async function submit() {
    if (busy.current) return;
    const found = validateIntake({ price, batches, unit: product.unit });
    setErrors(found);
    if (hasErrors(found)) {
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
      return;
    }
    busy.current = true;
    setSaving(true);
    toast.hide();
    let list = batches;
    try {
      for (const b of batches) {
        if (b.saved) continue;
        const qty = parseQty(b.qty);
        try {
          await api.batches.create({ productId: product.id, quantity: qty, buyPrice: unitPrice, expiredDate: b.date });
        } catch (err) {
          // Balasan hilang tapi mungkin sudah masuk: cocokkan saldo stok sebelum menganggapnya gagal.
          const savedQty = list.filter((x) => x.saved).reduce((s, x) => s + parseQty(x.qty), 0);
          let landed = false;
          if (outcomeUnknown(err)) {
            try { landed = round((await api.products.get(product.id)).stock) === round(stockBefore.current + savedQty + qty); } catch { /* anggap belum masuk */ }
          }
          if (!landed) { err.partial = true; throw err; }
        }
        list = list.map((x) => (x.key === b.key ? { ...x, saved: true } : x));
        setBatches(list);
      }
      const total = round(list.reduce((s, b) => s + parseQty(b.qty), 0));
      onDone({ product, before: stockBefore.current, after: round(stockBefore.current + total), batches: list, expDays });
    } catch (err) {
      const some = list.some((b) => b.saved);
      toast.show({
        icon: AlertIcon,
        title: 'Stok belum tersimpan',
        text: err.code === 'VALIDATION' ? errorText(err) : some ? 'Sebagian batch sudah masuk. Isian tetap ada.' : 'Isian tetap ada.',
        actionLabel: err.code === 'VALIDATION' ? undefined : 'Coba lagi',
        onAction: submit,
      });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      <SubPage withBar>
        <SubHeader title="Stok masuk" back="/stok" />
        <PickerField label="Produk" value={product.name} disabled={saving || batches.some((b) => b.saved)} onClick={() => setChanging(true)} />
        <TextField label={`Harga beli per ${product.unit}`} inputMode="numeric" placeholder="Rp 0" disabled={saving}
          value={price === '' ? '' : `Rp ${price}`} error={errors.price}
          onChange={(e) => { setPrice(moneyInput(e.target.value.replace(/^\s*rp\s?/i, ''))); setErrors((s) => ({ ...s, price: undefined })); }} />

        {batches.map((b, i) => {
          const past = b.date && expStatusOf(b.date, expDays) === 'expired';
          return (
            <section key={b.key} className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold">Batch {i + 1}</h2>
                {b.saved && <StatusChip tone="ok">Sudah tersimpan</StatusChip>}
                {!b.saved && batches.length > 1 && !saving && (
                  <button type="button" onClick={() => setBatches((l) => l.filter((x) => x.key !== b.key))} className="min-h-10 px-2 text-xs font-medium text-danger">Hapus batch</button>
                )}
              </div>
              <TextField label="Jumlah" inputMode="decimal" placeholder="0" value={b.qty} suffix={product.unit} disabled={saving || b.saved}
                error={errors.batches[b.key]} onChange={(e) => { patch(b.key, { qty: e.target.value }); setErrors((s) => ({ ...s, batches: { ...s.batches, [b.key]: undefined } })); }} />
              <PickerField label="Tanggal EXP (opsional)" value={b.date ? dateShort(b.date) : ''} placeholder="Pilih tanggal" disabled={saving || b.saved}
                hint={b.date ? undefined : 'Dikosongkan berarti “Belum dicatat”. Stok tetap tersimpan.'} onClick={() => setPicking(b.key)} />
              {past && <Notice tone="warn">Tanggal {dateShort(b.date)} sudah lewat. Periksa kemasan. Kalau benar, barang langsung bertanda Kedaluwarsa.</Notice>}
            </section>
          );
        })}
        <Button variant="outline" disabled={saving} onClick={() => setBatches((l) => [...l, newBatch()])}>Tambah batch lain</Button>
      </SubPage>
      <BottomBar>
        <p className="text-[13px] font-medium">{invalid ? 'Belum bisa disimpan' : `${num(totalQty)} ${product.unit}, total ${rupiah(totalQty * unitPrice)}`}</p>
        <Button busy={saving} onClick={submit}>Simpan stok masuk</Button>
      </BottomBar>

      {picking !== null && (
        <DatePickerSheet title="Tanggal EXP" value={batches.find((b) => b.key === picking)?.date} noneLabel="Tidak ada EXP"
          onClose={() => setPicking(null)} onPick={(d) => { patch(picking, { date: d }); setPicking(null); }} />
      )}
      {changing && <PickerSheet title="Produk" value={product.id} options={products.map((p) => ({ value: p.id, label: p.name, sub: `Sisa ${num(p.stock)} ${p.unit}` }))}
        onClose={() => setChanging(false)} onPick={(id) => { setChanging(false); if (id !== product.id) onChangeProduct(); }} />}
    </>
  );
}

function Done({ result, onAnother }) {
  const { product, before, after, batches, expDays } = result;
  return (
    <SubPage withBar>
      <SubHeader title="Stok masuk" back="/stok" />
      <h2 className="text-[22px]/[28px] font-semibold">Stok {product.name} bertambah</h2>
      <p className="text-[13px] text-ink-2">Dari {num(before)} menjadi {num(after)} {product.unit}</p>
      <ListGroup label="Batch yang masuk">
        {batches.map((b) => {
          const s = STATUS_OF[expStatusOf(b.date, expDays)];
          return <Row key={b.key} title={`${num(parseQty(b.qty))} ${product.unit}`} sub={b.date ? `EXP ${dateShort(b.date)}` : 'EXP belum dicatat'} chip={<StatusChip tone={STATUS_TONE[s]}>{STATUS_LABEL[s]}</StatusChip>} />;
        })}
      </ListGroup>
      <BottomBar>
        <Button onClick={onAnother}>Catat barang lain</Button>
        <Button variant="outline" onClick={() => navigate(`/stok/${product.id}`)}>Lihat stok</Button>
      </BottomBar>
    </SubPage>
  );
}
