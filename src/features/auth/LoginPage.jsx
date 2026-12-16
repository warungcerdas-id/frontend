import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { api } from '../../services/index.js';
import { setToken } from '../../services/auth.js';

const field = (error) =>
  `min-h-12 w-full rounded-xl border bg-surface px-3 text-[15px] outline-none focus:border-daun ${error ? 'border-danger-line' : 'border-line'}`;

const failure = {
  UNAUTHORIZED: 'Username atau kata sandi salah. Periksa lagi, lalu coba masuk.',
  NETWORK: 'Koneksi terputus. Belum bisa masuk. Periksa sinyal, lalu coba lagi.',
  TIMEOUT: 'Server sedang dalam proses pemanasan (cold start) atau sementara sibuk. Silakan tunggu sebentar, lalu coba lagi.',
};

// Mengikuti mockup Login. Label "Username" menggantikan "Nomor HP atau email" karena kontrak API memakai username.
export default function LoginPage({ expired = false, onLoggedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const missing = { username: !username.trim(), password: !password };

  async function submit(e) {
    e.preventDefault();
    setTouched(true);
    if (busy || missing.username || missing.password) return;
    setBusy(true);
    setError(null);
    try {
      const { token, user } = await api.auth.login(username.trim(), password);
      setToken(token);
      onLoggedIn(user);
    } catch (err) {
      setError(failure[err.code] ?? 'Belum bisa masuk. Coba lagi beberapa saat.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 pb-24">
      <h1 className="text-[30px]/[34px] font-semibold tracking-[-0.03em]">WarungCerdas</h1>
      <p className="mt-2 text-[13px] text-ink-2">Masuk untuk mulai mencatat.</p>
      <form onSubmit={submit} noValidate className="mt-4 space-y-3">
        {expired && !error && <p role="status" className="rounded-xl bg-warn-bg p-3 text-xs text-warn">Masuk dulu untuk membuka halaman itu. Keranjang Anda tetap aman.</p>}
        {error && <p role="alert" className="rounded-xl bg-danger-bg p-3 text-xs text-danger">{error}</p>}
        <label className="block text-[13px] font-medium">Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none"
            placeholder="Contoh: pakdede" className={`mt-1 ${field(touched && missing.username)}`} />
          {touched && missing.username && <span className="mt-1 block text-xs text-danger">Isi username.</span>}
        </label>
        <label className="block text-[13px] font-medium">Kata sandi
          <span className="relative mt-1 block">
            <input value={password} onChange={(e) => setPassword(e.target.value)} type={show ? 'text' : 'password'} autoComplete="current-password"
              placeholder="Kata sandi" className={`${field(touched && missing.password)} pr-16`} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}
              className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-ink-3">Lihat</button>
          </span>
          {touched && missing.password && <span className="mt-1 block text-xs text-danger">Isi kata sandi.</span>}
        </label>
        <Button type="submit" busy={busy} busyLabel="Masuk...">Masuk</Button>
      </form>
    </main>
  );
}
