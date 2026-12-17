import { useCallback, useEffect, useState } from 'react';
import Button from '../components/ui/Button.jsx';
import { Message } from '../components/ui/Bits.jsx';
import { ToastProvider } from '../components/ui/ToastHost.jsx';
import LoginPage from '../features/auth/LoginPage.jsx';
import { api } from '../services/index.js';
import { clearToken, getToken, onUnauthorized } from '../services/auth.js';
import { USE_MOCK } from '../services/config.js';
import BottomNav from './BottomNav.jsx';
import NavRail from './NavRail.jsx';
import { navigate, useLocation } from './router.jsx';
import { routes } from './routes.jsx';
import { matchRoute } from './routing.js';
import Splash from './Splash.jsx';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function App() {
  return <ToastProvider><Root /></ToastProvider>;
}

function Root() {
  const [phase, setPhase] = useState('splash'); // splash | login | app
  const [slow, setSlow] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => onUnauthorized(() => { setExpired(true); setPhase('login'); }), []);

  // Splash: bangunkan server (cold start sampai 30 detik) lalu periksa sesi.
  useEffect(() => {
    if (phase !== 'splash') return undefined;
    let live = true;
    const started = Date.now();
    const slowTimer = setTimeout(() => live && setSlow(true), 4000);
    (async () => {
      let next = 'login';
      if (USE_MOCK) next = 'app';
      else {
        await api.auth.wake().catch(() => {});
        if (getToken()) {
          try { await api.auth.me(); next = 'app'; } catch (err) {
            if (err.code === 'UNAUTHORIZED') clearToken(); else next = 'app'; // tidak ada sinyal: halaman menampilkan pesannya sendiri
          }
        }
      }
      await sleep(Math.max(0, (USE_MOCK ? 400 : 900) - (Date.now() - started)));
      if (live) setPhase(next);
    })();
    return () => { live = false; clearTimeout(slowTimer); };
  }, [phase]);

  const logout = useCallback(() => {
    clearToken();
    setExpired(false);
    navigate('/', { replace: true });
    setPhase('login');
  }, []);

  if (phase === 'splash') return <Splash slow={slow} />;
  if (phase === 'login') return <LoginPage expired={expired} onLoggedIn={() => { setExpired(false); setPhase('app'); }} />;
  return <Outlet onLogout={logout} />;
}

function Outlet({ onLogout }) {
  const { path, query } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  const match = matchRoute(routes, path);

  if (!match) {
    return (
      <div className="lg:pl-24">
        <NavRail />
        <main className="mx-auto max-w-md space-y-3 px-4 pt-16">
          <Message title="Halaman tidak ketemu" text="Alamat ini tidak ada di WarungCerdas." actionLabel="Ke Kasir" onAction={() => navigate('/', { replace: true })} />
        </main>
      </div>
    );
  }
  const { route, params } = match;
  const Page = route.component;
  return (
    <div className="lg:pl-24">
      <NavRail />
      <Page key={path} params={params} query={query} onLogout={onLogout} />
      {route.tab && <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md lg:hidden"><BottomNav /></div>}
    </div>
  );
}
