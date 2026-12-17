import { useState } from 'react';
import { navigate } from '../../app/router.jsx';
import Button from '../../components/ui/Button.jsx';
import DatePickerSheet from '../../components/ui/DatePickerSheet.jsx';
import { ListGroup, ListSkeleton, Message, Row, StatusChip } from '../../components/ui/Bits.jsx';
import { Notice, PickerField, TextField } from '../../components/ui/Form.jsx';
import { AlertIcon, CheckIcon } from '../../components/ui/icons.jsx';
import { DetailShell } from '../../components/ui/SidePanel.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { dateShort, dayMonth, dayTimeText, daysBetween, expStatusOf, todayIso } from '../../lib/dates.js';
import { num } from '../../lib/format.js';
import { errorText, outcomeUnknown } from '../../lib/messages.js';
import { hasMaxTwoDecimals, parseQty } from '../../lib/parse.js';
import { useLoad } from '../../lib/useLoad.js';
import { api } from '../../services/index.js';
import { getSettings } from '../../services/settings.js';
import { batchSummary, STATUS_LABEL, STATUS_TONE } from './lib/status.js';

const STATUS_OF = { expired: 'expired', near_exp: 'near', unrecorded: 'unrecorded', safe: 'safe' };
const TYPE_LABEL = { SALE: 'Penjualan', IN: 'Stok masuk', CORRECTION: 'Disesuaikan', SEPARATE: 'Dipisahkan', RETURN: 'Diretur' };
const round = (n) => Math.round(n * 100) / 100;

export const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${num(Math.abs(n))}`;

export default function StokDetailPage({ params }) {
  return <StokDetail id={params.id} />;
}

/** Desktop: the same detail inside the 440 px side panel next to the stock table. */
export function StokDetailPanel({ id, onClose, onChanged }) {
  return <StokDetail key={id} id={id} panel onClose={onClose} onChanged={onChanged} />;
}

function StokDetail({ id, panel = false, onClose, onChanged }) {
  const { expDays } = getSettings();
  const { status, data, error, reload } = useLoad(async () => {
    const [product, mutations] = await Promise.all([api.products.get(id), api.recap.mutations({ productId: id })]);
    const batches = product.batches.map((b) => ({ ...b, expStatus: expStatusOf(b.expiredDate, expDays) }))
      .sort((a, b) => (a.expiredDate ?? '9999').localeCompare(b.expiredDate ?? '9999'));
    return { product, batches, mutations };
  }, [id]);
  const toast = useToast();
  const [sheet, setSheet] = useState(null); // { kind: 'actions'|'separate'|'return'|'expiry', batch }

  const shell = { panel, back: '/stok', onClose };
  if (status === 'loading') return <DetailShell {...shell} title="Stok"><ListSkeleton rows={5} label="Memuat stok barang" /></DetailShell>;
  if (status === 'error') {
    return (
      <DetailShell {...shell} title="Stok">
        {error?.code === 'NOT_FOUND'
          ? <Message title="Barang tidak ditemukan" text="Mungkin sudah dihapus dari katalog." actionLabel="Kembali ke Stok" onAction={panel ? onClose : () => navigate('/stok')} />
          : <Message title="Stok belum bisa dimuat" text={errorText(error)} actionLabel="Muat ulang" onAction={reload} />}
      </DetailShell>
    );
  }

  const { product, batches, mutations } = data;
  const moved = mutations.filter((m) => m.type === 'SEPARATE' || m.type === 'RETURN');
  const summary = batchSummary(batches, product.unit);
  const empty = product.stock <= 0;

  const done = (title, text) => { toast.show({ icon: CheckIcon, title, text }); setSheet(null); reload(); onChanged?.(); };

  return (
    <>
      <DetailShell {...shell} title={product.name}
        footer={<Button variant="dark" onClick={() => navigate(`/stok/masuk?produk=${product.id}`)}>Catat stok masuk</Button>}>
        <section>
          <p className="text-[13px] text-ink-3">{moved.length ? 'Stok layak jual' : 'Stok tercatat'}</p>
          <p className="text-[34px]/[40px] font-semibold tracking-[-0.03em]">{num(product.stock)} {product.unit}</p>
          {summary && <p className="text-[13px] text-ink-2">{summary}</p>}
        </section>
        {empty && <Notice tone="danger">Stok habis. Penjualan tetap bisa dicatat sebagai koreksi.</Notice>}

        {!empty && batches.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-[13px] font-semibold">Batch</h2>
            <ListGroup label="Batch stok">
              {batches.map((b) => {
                const s = STATUS_OF[b.expStatus];
                return (
                  <Row key={b.id} title={`${num(b.remaining)} ${product.unit}`} sub={b.expiredDate ? `EXP ${dateShort(b.expiredDate)}` : 'EXP belum dicatat'}
                    chip={<StatusChip tone={STATUS_TONE[s]}>{STATUS_LABEL[s]}</StatusChip>} onClick={() => setSheet({ kind: 'actions', batch: b })} />
                );
              })}
            </ListGroup>
          </section>
        )}

        {moved.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-[13px] font-semibold">Dipisahkan dan diretur</h2>
            <ListGroup label="Dipisahkan dan diretur">
              {moved.slice(0, 5).map((m) => (
                <Row key={m.id} title={`${num(Math.abs(m.change))} ${product.unit}, ${TYPE_LABEL[m.type].toLowerCase()}`} sub={`${dayTimeText(m.createdAt)}, ${m.note}`} />
              ))}
            </ListGroup>
          </section>
        )}

        <section className="space-y-2">
          <h2 className="text-[13px] font-semibold">Mutasi stok</h2>
          {mutations.length ? (
            <ListGroup label="Mutasi stok">
              {mutations.slice(0, 6).map((m) => (
                <Row key={m.id} title={TYPE_LABEL[m.type]} sub={`${dayTimeText(m.createdAt)}${m.type === 'SALE' ? `, ${m.note}` : ''}`} right={signed(m.change)} />
              ))}
              <Row title="Lihat semua mutasi" onClick={() => navigate(`/rekap/mutasi?produk=${product.id}`)} />
            </ListGroup>
          ) : <p className="text-[13px] text-ink-3">Belum ada pergerakan stok.</p>}
          <p className="rounded-xl bg-sunken p-3 text-xs text-ink-2">Penjualan mengurangi total. Aplikasi tidak menebak batch mana yang terjual, jadi cek rak sesekali.</p>
        </section>
      </DetailShell>

      {sheet?.kind === 'actions' && <ActionsSheet product={product} batch={sheet.batch} onPick={(kind) => setSheet({ kind, batch: sheet.batch })} onClose={() => setSheet(null)} />}
      {(sheet?.kind === 'separate' || sheet?.kind === 'return') && (
        <DisposeSheet product={product} batch={sheet.batch} action={sheet.kind === 'separate' ? 'SEPARATE' : 'RETURN'} onClose={() => setSheet(null)} onDone={done} />
      )}
      {sheet?.kind === 'expiry' && <ExpirySheet product={product} batch={sheet.batch} onClose={() => setSheet(null)} onDone={done} />}
    </>
  );
}

function ActionsSheet({ product, batch, onPick, onClose }) {
  const days = batch.expiredDate ? daysBetween(todayIso(), batch.expiredDate) : null;
  const title = batch.expiredDate ? `${num(batch.remaining)} ${product.unit}, EXP ${dateShort(batch.expiredDate)}` : `${num(batch.remaining)} ${product.unit}, EXP belum dicatat`;
  const text = days === null ? 'Isi tanggal EXP dari kemasan supaya bisa dipantau.'
    : days < 0 ? `Sudah lewat ${-days} hari. Keluarkan dari rak supaya tidak terjual.`
      : days === 0 ? 'Kedaluwarsa hari ini. Keluarkan dari rak sebelum terjual.' : `${days} hari lagi kedaluwarsa.`;
  return (
    <Sheet label="Tindakan batch" onClose={onClose}>
      <h2 className="text-[17px] font-semibold">{title}</h2>
      <p className="mt-1 mb-3 text-[13px] text-ink-2">{text}</p>
      <div className="space-y-2">
        <Button variant="danger" onClick={() => onPick('separate')}>Pisahkan dari rak</Button>
        <Button variant="outline" onClick={() => onPick('return')}>Retur ke sales</Button>
        <Button variant="outline" onClick={() => onPick('expiry')}>{batch.expiredDate ? 'Perbaiki tanggal EXP' : 'Isi tanggal EXP'}</Button>
      </div>
    </Sheet>
  );
}

function DisposeSheet({ product, batch, action, onClose, onDone }) {
  const toast = useToast();
  const [text, setText] = useState(String(batch.remaining));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const qty = parseQty(text);
  const valid = qty > 0 && qty <= batch.remaining && hasMaxTwoDecimals(qty);
  const after = valid ? round(product.stock - qty) : null;
  const separate = action === 'SEPARATE';

  async function submit() {
    if (saving) return;
    if (!(qty > 0)) return setError('Jumlah harus lebih dari 0.');
    if (!hasMaxTwoDecimals(qty)) return setError('Maksimal 2 angka di belakang koma.');
    if (qty > batch.remaining) return setError(`Maksimal ${num(batch.remaining)} ${product.unit} di batch ini.`);
    setError(null);
    setSaving(true);
    const finish = () => onDone(separate ? `${num(qty)} ${product.unit} dipisahkan` : `${num(qty)} ${product.unit} diretur`, `Stok layak jual ${num(after)} ${product.unit}.`);
    try {
      await api.batches.dispose(batch.id, { action, quantity: qty });
      finish();
    } catch (err) {
      // Balasan bisa hilang padahal sudah tersimpan: bandingkan sisa batch sebelum mengulang.
      if (outcomeUnknown(err)) {
        try {
          const fresh = await api.products.get(product.id);
          const now = fresh.batches.find((b) => b.id === batch.id)?.remaining ?? 0;
          if (round(batch.remaining - now) === qty) { finish(); return; }
        } catch { /* lanjut ke pesan gagal */ }
      }
      toast.show({ icon: AlertIcon, title: `${separate ? 'Pemisahan' : 'Retur'} belum tersimpan`, text: err.code === 'VALIDATION' ? errorText(err) : 'Stok tidak berubah.', actionLabel: err.code === 'VALIDATION' ? undefined : 'Coba lagi', onAction: submit });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet label={separate ? 'Pisahkan batch' : 'Retur batch'} onClose={onClose} locked={saving}>
      <h2 className="text-[17px] font-semibold">{separate ? `Pisahkan ${valid ? num(qty) : ''} ${product.unit}?` : `Retur ${valid ? num(qty) : ''} ${product.unit} ke sales?`}</h2>
      <p className="mt-1 mb-3 text-[13px] text-ink-2">
        {valid ? `Stok layak jual turun dari ${num(product.stock)} menjadi ${num(after)} ${product.unit}${separate ? '.' : ', dan masuk catatan retur.'}` : 'Isi jumlah yang dikeluarkan dari rak.'}
      </p>
      <TextField label="Jumlah" inputMode="decimal" value={text} suffix={product.unit} error={error} disabled={saving}
        onChange={(e) => { setText(e.target.value); setError(null); }} />
      <div className="mt-3 space-y-2">
        <Button variant={separate ? 'danger' : 'dark'} busy={saving} onClick={submit}>{separate ? 'Ya, pisahkan' : 'Ya, catat retur'}</Button>
        <Button variant="outline" disabled={saving} onClick={onClose}>Batal</Button>
      </div>
    </Sheet>
  );
}

function ExpirySheet({ product, batch, onClose, onDone }) {
  const toast = useToast();
  const [date, setDate] = useState(batch.expiredDate);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (saving) return;
    if (!date) { toast.show({ icon: AlertIcon, title: 'Pilih tanggal EXP dulu', text: 'Lihat tanggal di kemasan.' }); return; }
    setSaving(true);
    try {
      await api.batches.setExpiry(batch.id, date);
      onDone('EXP tersimpan', `${num(batch.remaining)} ${product.unit}, ${dateShort(date)}.`);
    } catch (err) {
      toast.show({ icon: AlertIcon, title: 'EXP belum tersimpan', text: err.code === 'NOT_SUPPORTED' ? errorText(err) : 'Stok tidak berubah.', actionLabel: err.code === 'NOT_SUPPORTED' ? undefined : 'Coba lagi', onAction: submit });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Sheet label="Isi EXP" onClose={onClose} locked={saving}>
        <h2 className="text-[17px] font-semibold">Isi EXP untuk {num(batch.remaining)} {product.unit}</h2>
        <p className="mt-1 mb-3 text-[13px] text-ink-2">Lihat tanggal di kemasan. Cukup sekali untuk batch ini.</p>
        <PickerField label="Tanggal EXP" value={date ? dateShort(date) : ''} placeholder="Pilih tanggal" disabled={saving} onClick={() => setPicking(true)} />
        <div className="mt-3 space-y-2">
          <Button busy={saving} onClick={submit}>Simpan EXP</Button>
          <Button variant="outline" disabled={saving} onClick={onClose}>Batal</Button>
        </div>
      </Sheet>
      {picking && <DatePickerSheet value={date} title="Tanggal EXP" onClose={() => setPicking(false)} onPick={(d) => { setDate(d); setPicking(false); }} />}
    </>
  );
}
