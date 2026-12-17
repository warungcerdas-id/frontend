import { useEffect, useState } from 'react';
import { Awning } from '../../components/ui/Brand.jsx';
import Button from '../../components/ui/Button.jsx';
import { CameraIcon, CartIcon, ClipboardIcon, LockIcon, OfflineIcon } from '../../components/ui/icons.jsx';
import { useToast } from '../../components/ui/ToastHost.jsx';
import { USE_MOCK } from '../../services/config.js';
import { api } from '../../services/index.js';
import { setToken } from '../../services/auth.js';

// Figma "Input": label always visible, 52 px box, error = 2 px red line plus a message that says how to fix it.
const field = (error) =>
  `h-13 w-full rounded-xl border bg-surface px-3.5 text-base outline-none placeholder:text-ink-3 disabled:bg-sunken disabled:text-ink-2 ${
    error ? 'border-danger-line shadow-[inset_0_0_0_1px_var(--color-danger-line)]' : 'border-line focus:border-daun focus:shadow-[inset_0_0_0_1px_var(--color-daun)]'}`;

const failure = {
  UNAUTHORIZED: 'Username atau kata sandi salah. Periksa lagi, lalu coba masuk.',
  TIMEOUT: 'Server sedang dalam proses pemanasan (cold start) atau sementara sibuk. Silakan tunggu sebentar, lalu coba lagi.',
};

// Desktop brand panel: what the app does, in the shop's own words.
// Brand panel entrance: each item starts 90 ms after the one before it.
const enter = (step) => ({ animationDelay: `${step * 90}ms` });

const FEATURES = [
  { icon: CartIcon, title: 'Kasir cepat', text: 'Catat jualan, termasuk barang timbangan.' },
  { icon: ClipboardIcon, title: 'Stok dan kedaluwarsa', text: 'Tahu barang yang menipis atau hampir lewat EXP.' },
  { icon: CameraIcon, title: 'Hitung stok dari foto', text: 'AI menghitung barang di rak. Masih beta.' },
];

/**
 * Login (Figma "Login v4" mobile, "Desktop · Login"). The label says "Username" instead of
 * "Nomor HP atau email" because the API contract signs in with a username.
 */
export default function LoginPage({ expired = false, onLoggedIn }) {
  const toast = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null); // { code, text }

  const [slow, setSlow] = useState(false); // login waits for a cold server; say so after a few seconds
  useEffect(() => {
    if (!busy) { setSlow(false); return undefined; }
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, [busy]);

  const missing = { username: !username.trim(), password: !password };
  const wrong = error?.code === 'UNAUTHORIZED';

  async function signIn() {
    setTouched(true);
    if (busy || missing.username || missing.password) return;
    setBusy(true);
    setError(null);
    toast.hide();
    try {
      const { token, user } = await api.auth.login(username.trim(), password);
      setToken(token);
      onLoggedIn(user);
    } catch (err) {
      if (err.code === 'NETWORK') {
        toast.show({ icon: OfflineIcon, title: 'Koneksi terputus', text: 'Belum bisa masuk.', actionLabel: 'Coba lagi', onAction: signIn });
      } else {
        setError({ code: err.code, text: failure[err.code] ?? 'Belum bisa masuk. Coba lagi beberapa saat.' });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh bg-canvas lg:grid lg:grid-cols-2">
      {/* Desktop brand panel: same 440 px column and vertical centre as the form, so both halves mirror. */}
      <section className="hidden items-center justify-center bg-ink px-12 text-white lg:flex">
        <div className="w-full max-w-[440px]">
          <div className="h-[126.5px] w-[114.4px] animate-enter"><Awning breeze className="origin-top-left scale-[1.1]" /></div>
          <p className="mt-6 animate-enter text-[48px]/[56px] font-semibold tracking-[-0.02em]" style={enter(1)}>WarungCerdas</p>
          <p className="mt-2 animate-enter text-xl/[28px] text-white/72" style={enter(2)}>Catat jualan dan stok warung, cepat dan rapi.</p>
          <ul className="mt-10 space-y-4 border-t border-white/12 pt-8">
            {FEATURES.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex animate-enter gap-3.5" style={enter(3 + i)}>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/8 text-kunyit"><Icon className="size-5" /></span>
                <span>
                  <span className="block text-[15px]/[20px] font-semibold">{title}</span>
                  <span className="block text-sm/[20px] text-white/60">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="lg:flex lg:items-center lg:justify-center lg:px-12 lg:py-16">
        {/* Mobile brand header: gives the screen the shop's identity instead of a bare form. */}
        <header className="bg-ink px-6 pt-[max(3.5rem,env(safe-area-inset-top))] pb-14 text-white lg:hidden">
          <div className="mx-auto max-w-md">
            <div className="h-[69px] w-[62.4px] animate-enter"><Awning breeze className="origin-top-left scale-[0.6]" /></div>
            <p className="mt-4 animate-enter text-[30px]/[36px] font-semibold tracking-[-0.02em]" style={enter(1)}>WarungCerdas</p>
            <p className="mt-1 animate-enter text-[15px]/[21px] text-white/72" style={enter(2)}>Catat jualan dan stok warung, cepat dan rapi.</p>
          </div>
        </header>

        <div className="relative mx-auto -mt-8 max-w-md px-4 pb-10 lg:mt-0 lg:w-[440px] lg:max-w-none lg:px-0 lg:pb-0">
        <form onSubmit={(e) => { e.preventDefault(); signIn(); }} noValidate
          className="flex flex-col gap-4 rounded-[20px] bg-surface p-5 shadow-float lg:gap-[18px] lg:bg-transparent lg:p-0 lg:shadow-none">
          <div>
            <h1 className="text-[24px]/[30px] font-semibold tracking-[-0.02em] lg:text-[32px]/[43px]">Masuk</h1>
            <p className="mt-1 text-base/[22px] text-ink-2">Masuk untuk mulai mencatat.</p>
          </div>
          {expired && !error && <p role="status" className="rounded-xl bg-warn-bg p-3 text-[13px] text-warn">Masuk dulu untuk membuka halaman itu. Keranjang Anda tetap aman.</p>}
          {error && <p role="alert" className="rounded-xl bg-danger-bg p-3 text-[13px] text-danger">{error.text}</p>}

          <label className="block text-sm/[19px] font-semibold">Username
            <input value={username} onChange={(e) => { setUsername(e.target.value); setError(null); }} autoComplete="username" autoCapitalize="none"
              disabled={busy} placeholder="Contoh: pakdede" aria-invalid={(touched && missing.username) || wrong}
              className={`mt-1.5 font-normal ${field((touched && missing.username) || wrong)}`} />
            {touched && missing.username && <span className="mt-1.5 block text-[13px] font-normal text-danger">Isi username.</span>}
          </label>
          <label className="block text-sm/[19px] font-semibold">Kata sandi
            <span className="relative mt-1.5 block font-normal">
              <input value={password} onChange={(e) => { setPassword(e.target.value); setError(null); }} type={show ? 'text' : 'password'}
                autoComplete="current-password" disabled={busy} placeholder="Kata sandi" aria-invalid={(touched && missing.password) || wrong}
                className={`${field((touched && missing.password) || wrong)} pr-18`} />
              <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}
                className="absolute inset-y-0 right-0 px-3 text-base text-ink-3">Lihat</button>
            </span>
            {touched && missing.password && <span className="mt-1.5 block text-[13px] font-normal text-danger">Isi kata sandi.</span>}
          </label>
          <Button type="submit" busy={busy} busyLabel="Masuk..." className="min-h-13!">Masuk</Button>
          {slow && <p role="status" className="text-center text-[13px] text-ink-2">Server sedang bangun. Bisa sampai 1 menit, mohon tunggu.</p>}
        </form>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[13px] text-ink-2"><LockIcon className="size-4" />Data toko hanya terbuka setelah masuk.</p>
        {USE_MOCK && (
          <p className="mt-2 text-center text-xs text-ink-3">Mode data simulasi: isi username apa saja dan kata sandi password123.</p>
        )}
        </div>
      </div>
    </main>
  );
}
