import { useEffect, useState } from 'react';
import { Awning } from '../../components/ui/Brand.jsx';
import Button from '../../components/ui/Button.jsx';
import { OfflineIcon } from '../../components/ui/icons.jsx';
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
      <section className="hidden flex-col justify-center bg-ink px-18 pb-16 text-white lg:flex">
        <div className="h-[126.5px] w-[114.4px]"><Awning className="origin-top-left scale-[1.1]" /></div>
        <p className="mt-5 text-[48px]/[65px] font-semibold tracking-[-0.02em]">WarungCerdas</p>
        <p className="mt-1 text-xl/[27px] text-white/72">Catat jualan dan stok warung, cepat dan rapi.</p>
      </section>

      <div className="mx-auto max-w-md px-4 pt-[116px] pb-24 lg:mx-0 lg:flex lg:max-w-none lg:justify-center lg:px-8 lg:pt-[250px]">
        <form onSubmit={(e) => { e.preventDefault(); signIn(); }} noValidate className="flex w-full flex-col gap-4 lg:max-w-[440px] lg:gap-[18px]">
          <h1 className="text-[36px]/[49px] font-semibold lg:text-[32px]/[43px] lg:tracking-[-0.02em]">
            <span className="lg:hidden">WarungCerdas</span><span className="hidden lg:inline">Masuk</span>
          </h1>
          <p className="text-base/[22px] text-ink-2">Masuk untuk mulai mencatat.</p>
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
          {USE_MOCK && (
            <p className="text-center text-xs text-ink-3">Mode data simulasi: isi username apa saja dan kata sandi password123.</p>
          )}
        </form>
      </div>
    </main>
  );
}
