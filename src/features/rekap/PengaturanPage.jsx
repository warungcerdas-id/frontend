import { useRef, useState } from 'react';
import { navigate } from '../../app/router.jsx';
import Button from '../../components/ui/Button.jsx';
import { ListGroup, Row, Segmented } from '../../components/ui/Bits.jsx';
import { TextField, Toggle } from '../../components/ui/Form.jsx';
import { AlertIcon, CheckIcon } from '../../components/ui/icons.jsx';
import { BottomBar, SubHeader, SubPage } from '../../components/ui/Page.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { parseQty } from '../../lib/parse.js';
import { USE_MOCK } from '../../services/config.js';
import { DEFAULT_DISPLAY, getDisplay, getSettings, saveDisplay, saveSettings, TEXT_SIZES, validateSettings } from '../../services/settings.js';

/** One settings group. On desktop the groups sit in two columns (like Panduan). */
function Card({ title, text, children }) {
  return (
    <section aria-label={title} className="space-y-3 rounded-[20px] border border-hairline bg-surface p-4 lg:p-5">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {text && <p className="text-xs text-ink-3">{text}</p>}
      </div>
      {children}
    </section>
  );
}

export default function PengaturanPage({ onLogout }) {
  const toast = useToast();
  const initial = getSettings();
  const [expDays, setExpDays] = useState(String(initial.expDays));
  const [minStock, setMinStock] = useState(String(initial.minStock));
  const [display, setDisplay] = useState(getDisplay);
  const displayRef = useRef(display); // latest value, so two quick taps never overwrite each other
  const [errors, setErrors] = useState({});
  const [leaving, setLeaving] = useState(false);

  const next = () => ({ expDays: /^\d+$/.test(expDays.trim()) ? Number(expDays) : NaN, minStock: parseQty(minStock) });

  function submit() {
    const values = next();
    const found = validateSettings(values);
    setErrors(found);
    if (Object.keys(found).length) { requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus()); return; }
    if (saveSettings(values)) toast.show({ icon: CheckIcon, title: 'Pengaturan tersimpan', text: 'Tanda dihitung ulang.' });
    else toast.show({ icon: AlertIcon, title: 'Pengaturan belum tersimpan', text: 'Nilai lama masih dipakai.', actionLabel: 'Coba lagi', onAction: submit });
  }

  // Display changes apply at once on this device; only the stock values wait for "Simpan pengaturan".
  function changeDisplay(patch) {
    const value = { ...displayRef.current, ...patch };
    displayRef.current = value;
    setDisplay(value);
    if (!saveDisplay(value)) toast.show({ icon: AlertIcon, title: 'Tampilan belum tersimpan', text: 'Berlaku sampai halaman ditutup.' });
  }

  return (
    <>
      <SubPage withBar wide>
        <SubHeader title="Pengaturan" back="/rekap" />
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
          <Card title="Tampilan" text="Langsung berlaku di perangkat ini.">
            <div className="space-y-1.5">
              <p className="text-[13px] font-semibold">Ukuran teks</p>
              <Segmented items={TEXT_SIZES} active={display.textSize} onSelect={(textSize) => changeDisplay({ textSize })} label="Ukuran teks" />
              <p className="rounded-xl bg-sunken px-3 py-2 text-[13px] text-ink-2">Contoh: Beras Medium 5 kg, Rp 68.000. Teks dan tombol ikut membesar atau mengecil.</p>
            </div>
            <Toggle label="Kurangi animasi" hint="Gerakan di layar dibuat nyaris diam. Cocok untuk HP yang berat." checked={display.reduceMotion}
              onChange={(reduceMotion) => changeDisplay({ reduceMotion })} />
          </Card>

          <Card title="Stok" text="Tanda peringatan di Stok, Kasir, dan Rekap.">
            <TextField label="Tanda “Hampir kedaluwarsa”" inputMode="numeric" suffix="hari" value={expDays} error={errors.expDays}
              hint={`Barang diberi tanda mulai ${Number(expDays) > 0 ? expDays : 30} hari sebelum EXP.`}
              onChange={(e) => { setExpDays(e.target.value); setErrors((s) => ({ ...s, expDays: undefined })); }} />
            <TextField label="Batas stok menipis (bawaan)" inputMode="decimal" value={minStock} error={errors.minStock} hint="Berlaku untuk produk baru. Bisa diubah untuk tiap produk."
              onChange={(e) => { setMinStock(e.target.value); setErrors((s) => ({ ...s, minStock: undefined })); }} />
          </Card>

          <Card title="Riwayat dan bantuan">
            <ListGroup label="Menu">
              <Row title="Riwayat stok masuk" onClick={() => navigate('/rekap/masuk')} />
              <Row title="Mutasi stok" onClick={() => navigate('/rekap/mutasi')} />
              <Row title="Dasbor insight" onClick={() => navigate('/dasbor')} />
              <Row title="Panduan penggunaan" onClick={() => navigate('/panduan')} />
            </ListGroup>
          </Card>

          <Card title="Tentang aplikasi">
            <dl className="space-y-2 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-ink-3">Sumber data</dt><dd className="font-semibold">{USE_MOCK ? 'Data simulasi' : 'Server toko'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-ink-3">Tempat pengaturan</dt><dd className="font-semibold">Perangkat ini saja</dd></div>
            </dl>
            <Button variant="outline" onClick={() => { changeDisplay(DEFAULT_DISPLAY); toast.show({ icon: CheckIcon, title: 'Tampilan kembali ke bawaan' }); }}>Kembalikan tampilan ke bawaan</Button>
            {/* Desktop has Keluar in the sidebar. */}
            <div className="lg:hidden"><Button variant="danger" onClick={() => setLeaving(true)}>Keluar</Button></div>
          </Card>
        </div>
      </SubPage>
      <BottomBar wide><Button onClick={submit}>Simpan pengaturan</Button></BottomBar>
      {leaving && (
        <Sheet label="Keluar" onClose={() => setLeaving(false)}>
          <h2 className="text-[17px] font-semibold">Keluar dari WarungCerdas?</h2>
          <p className="mt-1 mb-3 text-[13px] text-ink-2">Perlu masuk lagi untuk mencatat penjualan.</p>
          <div className="space-y-2">
            <Button variant="danger" onClick={onLogout}>Keluar</Button>
            <Button variant="outline" onClick={() => setLeaving(false)}>Batal</Button>
          </div>
        </Sheet>
      )}
    </>
  );
}
