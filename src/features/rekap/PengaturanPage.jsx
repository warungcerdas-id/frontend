import { useState } from 'react';
import { navigate } from '../../app/router.jsx';
import Button from '../../components/ui/Button.jsx';
import { ListGroup, Row } from '../../components/ui/Bits.jsx';
import { TextField } from '../../components/ui/Form.jsx';
import { AlertIcon, CheckIcon } from '../../components/ui/icons.jsx';
import { BottomBar, SubHeader, SubPage } from '../../components/ui/Page.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { parseQty } from '../../lib/parse.js';
import { getSettings, saveSettings, validateSettings } from '../../services/settings.js';

export default function PengaturanPage({ onLogout }) {
  const toast = useToast();
  const initial = getSettings();
  const [expDays, setExpDays] = useState(String(initial.expDays));
  const [minStock, setMinStock] = useState(String(initial.minStock));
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

  return (
    <>
      <SubPage withBar>
        <SubHeader title="Pengaturan" back="/rekap" />
        <TextField label="Tanda “Hampir kedaluwarsa”" inputMode="numeric" suffix="hari" value={expDays} error={errors.expDays}
          hint={`Barang diberi tanda mulai ${Number(expDays) > 0 ? expDays : 30} hari sebelum EXP.`}
          onChange={(e) => { setExpDays(e.target.value); setErrors((s) => ({ ...s, expDays: undefined })); }} />
        <TextField label="Batas stok menipis (bawaan)" inputMode="decimal" value={minStock} error={errors.minStock} hint="Berlaku untuk produk baru. Bisa diubah untuk tiap produk."
          onChange={(e) => { setMinStock(e.target.value); setErrors((s) => ({ ...s, minStock: undefined })); }} />
        <ListGroup label="Menu">
          <Row title="Riwayat stok masuk" onClick={() => navigate('/rekap/masuk')} />
          <Row title="Mutasi stok" onClick={() => navigate('/rekap/mutasi')} />
          <Row title="Dasbor insight" onClick={() => navigate('/dasbor')} />
          <Row title="Panduan penggunaan" onClick={() => navigate('/panduan')} />
        </ListGroup>
        <Button variant="danger" onClick={() => setLeaving(true)}>Keluar</Button>
      </SubPage>
      <BottomBar><Button onClick={submit}>Simpan pengaturan</Button></BottomBar>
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
