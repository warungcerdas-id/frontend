import { useMemo, useRef, useState } from 'react';
import { navigate } from '../../app/router.jsx';
import Button from '../../components/ui/Button.jsx';
import { ListGroup, ListSkeleton, Message, PickerSheet, Row, StatusChip } from '../../components/ui/Bits.jsx';
import { Notice, PickerField, TextField } from '../../components/ui/Form.jsx';
import { AlertIcon, CameraIcon } from '../../components/ui/icons.jsx';
import { BottomBar, SubHeader, SubPage } from '../../components/ui/Page.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { num } from '../../lib/format.js';
import { errorText, outcomeUnknown } from '../../lib/messages.js';
import { hasMaxTwoDecimals, parseQty } from '../../lib/parse.js';
import { useLoad } from '../../lib/useLoad.js';
import { api } from '../../services/index.js';
import { saveLastCheck } from '../../services/settings.js';
import ScanSheet from '../scan/ScanSheet.jsx';

const round = (n) => Math.round(n * 100) / 100;
export const REASONS = ['Pecah atau rusak', 'Salah catat', 'Hilang', 'Dipakai sendiri', 'Lainnya'];
const SAMPLE_SIZE = 5;

/** Bandingkan hitungan dengan catatan. counted: { id: teks }. Kosong = tidak dihitung. */
export function compareCounts(products, counted) {
  const errors = {};
  const rows = [];
  for (const p of products) {
    const text = String(counted[p.id] ?? '').trim();
    if (text === '') continue;
    const n = parseQty(text);
    if (Number.isNaN(n)) errors[p.id] = 'Isi angka, misalnya 11,5.';
    else if (n < 0) errors[p.id] = 'Jumlah tidak boleh minus. Isi 0 kalau habis.';
    else if (!hasMaxTwoDecimals(n)) errors[p.id] = 'Maksimal 2 angka di belakang koma.';
    else rows.push({ product: p, recorded: p.stock, counted: n, diff: round(n - p.stock) });
  }
  return { errors, rows };
}

export default function CekStokPage() {
  const { status, data, error, reload } = useLoad(() => api.products.list(), []);
  const [phase, setPhase] = useState({ name: 'count' }); // count | result | adjust | done
  const [counted, setCounted] = useState({});
  const [extra, setExtra] = useState([]);
  const [adjusted, setAdjusted] = useState({}); // productId -> { diff, reason }

  const products = data ?? [];
  const sample = useMemo(() => {
    const base = [...products].filter((p) => p.stock > 0).sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite)).slice(0, SAMPLE_SIZE);
    const more = extra.map((id) => products.find((p) => p.id === id)).filter((p) => p && !base.some((b) => b.id === p.id));
    return [...base, ...more];
  }, [products, extra]);

  if (status === 'loading') return <SubPage><SubHeader title="Cek stok fisik" back="/stok" /><ListSkeleton rows={4} label="Memuat barang" /></SubPage>;
  if (status === 'error') return <SubPage><SubHeader title="Cek stok fisik" back="/stok" /><Message title="Barang belum bisa dimuat" text={errorText(error)} actionLabel="Muat ulang" onAction={reload} /></SubPage>;
  if (!products.length) return <SubPage><SubHeader title="Cek stok fisik" back="/stok" /><Message title="Belum ada barang" text="Tambah produk dan catat stok masuk dulu." actionLabel="Catat stok masuk" onAction={() => navigate('/stok/masuk')} /></SubPage>;

  if (phase.name === 'count') {
    return <Count sample={sample} products={products} counted={counted} setCounted={setCounted} addExtra={(id) => setExtra((l) => [...l, id])}
      onCompare={(rows) => {
        const mismatch = rows.filter((r) => r.diff !== 0);
        saveLastCheck({ at: new Date().toISOString(), total: rows.length, matched: rows.length - mismatch.length, diffs: mismatch.map((r) => ({ name: r.product.name, unit: r.product.unit, diff: r.diff })) });
        setAdjusted({});
        setPhase({ name: 'result', rows });
      }} />;
  }

  const rows = phase.rows;
  const pending = rows.filter((r) => r.diff !== 0 && !adjusted[r.product.id]);

  if (phase.name === 'adjust') {
    return <Adjust row={phase.row} onBack={() => setPhase({ name: 'result', rows })} onSaved={(reason) => {
      const next = { ...adjusted, [phase.row.product.id]: { diff: phase.row.diff, reason } };
      setAdjusted(next);
      const left = rows.filter((r) => r.diff !== 0 && !next[r.product.id]);
      setPhase(left.length ? { name: 'result', rows } : { name: 'done', rows });
    }} />;
  }

  if (phase.name === 'done') {
    return (
      <SubPage withBar>
        <SubHeader title="Cek stok fisik" back="/stok" />
        <h2 className="text-[22px]/[28px] font-semibold">Stok sudah sesuai rak</h2>
        <p className="text-[13px] text-ink-2">Penyesuaian tercatat di mutasi stok.</p>
        <ListGroup label="Penyesuaian">
          {rows.filter((r) => adjusted[r.product.id]).map((r) => (
            <Row key={r.product.id} title={r.product.name} sub={adjusted[r.product.id].reason} right={`${r.diff > 0 ? '+' : '−'}${num(Math.abs(r.diff))} ${r.product.unit}`} />
          ))}
        </ListGroup>
        <BottomBar><Button variant="dark" onClick={() => navigate('/stok')}>Kembali ke stok</Button></BottomBar>
      </SubPage>
    );
  }

  const matched = rows.filter((r) => r.diff === 0).length;
  const allMatch = rows.every((r) => r.diff === 0);
  return (
    <SubPage withBar>
      <SubHeader title="Hasil hitung" back="/stok" />
      <h2 className="text-[22px]/[28px] font-semibold">{allMatch ? 'Semua cocok' : `${matched + Object.keys(adjusted).length} dari ${rows.length} cocok`}</h2>
      {allMatch && <p className="text-[13px] text-ink-2">Catatan stok sudah sama dengan isi rak.</p>}
      <ListGroup label="Hasil hitung">
        {rows.map((r) => {
          const done = adjusted[r.product.id];
          const u = r.product.unit;
          const chip = r.diff === 0 || done ? <StatusChip tone="ok">{done ? 'Disesuaikan' : 'Cocok'}</StatusChip>
            : <StatusChip tone="warn">{r.diff < 0 ? 'Kurang' : 'Lebih'} {num(Math.abs(r.diff))} {u}</StatusChip>;
          return (
            <Row key={r.product.id} title={r.product.name} sub={`Tercatat ${num(r.recorded)} ${u}, dihitung ${num(r.counted)} ${u}`} chip={chip}
              onClick={r.diff !== 0 && !done ? () => setPhase({ name: 'adjust', row: r, rows }) : undefined} />
          );
        })}
      </ListGroup>
      <BottomBar>
        {pending.length > 0 ? <Button onClick={() => setPhase({ name: 'adjust', row: pending[0], rows })}>Sesuaikan {pending[0].product.name}</Button>
          : <Button variant="dark" onClick={() => navigate('/stok')}>Kembali ke stok</Button>}
        <Button variant="outline" onClick={() => { setCounted({}); setPhase({ name: 'count' }); }}>Hitung ulang</Button>
      </BottomBar>
    </SubPage>
  );
}

function Count({ sample, products, counted, setCounted, addExtra, onCompare }) {
  const [errors, setErrors] = useState({});
  const [empty, setEmpty] = useState(false);
  const [adding, setAdding] = useState(false);
  const [scanning, setScanning] = useState(false);

  function compare() {
    const { errors: found, rows } = compareCounts(sample, counted);
    setErrors(found);
    setEmpty(!Object.keys(found).length && rows.length === 0);
    if (Object.keys(found).length) requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
    else if (rows.length) onCompare(rows);
  }
  const remaining = products.filter((p) => !sample.some((s) => s.id === p.id));

  return (
    <>
      <SubPage withBar>
        <SubHeader title="Cek stok fisik" back="/stok" />
        <p className="text-[13px] text-ink-2">Hitung barang di rak, lalu isi jumlahnya.</p>
        {empty && <Notice tone="warn">Isi jumlah minimal satu barang.</Notice>}
        {sample.map((p) => (
          <TextField key={p.id} label={`${p.name} (tercatat ${num(p.stock)})`} inputMode="decimal" suffix={p.unit} value={counted[p.id] ?? ''} error={errors[p.id]}
            onChange={(e) => { setCounted((c) => ({ ...c, [p.id]: e.target.value })); setErrors((s) => ({ ...s, [p.id]: undefined })); setEmpty(false); }} />
        ))}
        <Button variant="outline" onClick={() => setScanning(true)}><CameraIcon className="size-5" />Hitung dari foto</Button>
        {remaining.length > 0 && <Button variant="outline" onClick={() => setAdding(true)}>Tambah barang lain</Button>}
      </SubPage>
      <BottomBar><Button onClick={compare}>Bandingkan</Button></BottomBar>
      {adding && <PickerSheet title="Tambah barang" options={remaining.map((p) => ({ value: p.id, label: p.name, sub: `Tercatat ${num(p.stock)} ${p.unit}` }))}
        onClose={() => setAdding(false)} onPick={(id) => { addExtra(id); setAdding(false); }} />}
      {scanning && <ScanSheet mode="all" products={products} onClose={() => setScanning(false)} onUse={(items) => {
        items.forEach((i) => { if (!sample.some((s) => s.id === i.product.id)) addExtra(i.product.id); });
        setCounted((c) => ({ ...c, ...Object.fromEntries(items.map((i) => [i.product.id, String(i.amount)])) }));
        setScanning(false);
      }} />}
    </>
  );
}

function Adjust({ row, onBack, onSaved }) {
  const toast = useToast();
  const { product, recorded, counted } = row;
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState('');
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    toast.hide();
    try {
      await api.stock.adjust({ productId: product.id, counted, reason, note: note.trim() });
      onSaved(reason);
    } catch (err) {
      if (outcomeUnknown(err)) {
        try { if (round((await api.products.get(product.id)).stock) === counted) { onSaved(reason); return; } } catch { /* tetap dianggap gagal */ }
      }
      const unsupported = err.code === 'NOT_SUPPORTED';
      toast.show({ icon: AlertIcon, title: 'Penyesuaian belum tersimpan', text: unsupported ? errorText(err) : 'Stok tidak berubah.', actionLabel: unsupported ? undefined : 'Coba lagi', onAction: submit });
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      <SubPage withBar>
        <SubHeader title={`Sesuaikan ${product.name}`} back="/stok/cek" right={null} />
        <h2 className="text-[22px]/[28px] font-semibold">{num(recorded)} {product.unit} menjadi {num(counted)} {product.unit}</h2>
        <PickerField label="Penyebab" value={reason} disabled={saving} onClick={() => setPicking(true)} />
        <TextField label="Catatan (opsional)" placeholder="Contoh: retak saat ditata" value={note} disabled={saving} maxLength={200} onChange={(e) => setNote(e.target.value)} />
        <button type="button" onClick={onBack} disabled={saving} className="min-h-10 text-[13px] font-medium text-ink-2 underline">Kembali ke hasil</button>
      </SubPage>
      <BottomBar><Button busy={saving} onClick={submit}>Simpan penyesuaian</Button></BottomBar>
      {picking && <PickerSheet title="Penyebab" value={reason} options={REASONS.map((r) => ({ value: r, label: r }))} onClose={() => setPicking(false)} onPick={(v) => { setReason(v); setPicking(false); }} />}
    </>
  );
}
