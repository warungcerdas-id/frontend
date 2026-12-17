import { useCallback, useEffect, useState } from 'react';
import Button from '../components/ui/Button.jsx';
import { Message } from '../components/ui/Bits.jsx';
import { ToastProvider } from '../components/ui/ToastHost.jsx';
import LoginPage from '../features/auth/LoginPage.jsx';
import { api } from '../services/index.js';
import { clearToken, getToken, onUnauthorized } from '../services/auth.js';
import BottomNav from './BottomNav.jsx';
import NavRail from './NavRail.jsx';
import { navigate, useLocation } from './router.jsx';
import { routes } from './routes.jsx';
import { matchRoute } from './routing.js';
import Splash from './Splash.jsx';

export default function App() {
  return <ToastProvider><Root /></ToastProvider>;
}

function Root() {
  const [phase, setPhase] = useState('splash'); // splash | login | app
  const [next, setNext] = useState(null); // where the splash goes once the session is known
  const [introDone, setIntroDone] = useState(false);
  const [fading, setFading] = useState(false); // splash fading out over the next screen
  const [slow, setSlow] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => onUnauthorized(() => { setExpired(true); setPhase('login'); }), []);

  // Splash: wake the server (cold start up to 30 s), then check the session. No valid session = login first,
  // in mock mode too, so the shop's data never opens without signing in.
  useEffect(() => {
    let live = true;
    const slowTimer = setTimeout(() => live && setSlow(true), 4000);
    (async () => {
      let target = 'login';
      await api.auth.wake().catch(() => {});
      if (getToken()) {
        try { await api.auth.me(); target = 'app'; } catch (err) {
          if (err.code === 'UNAUTHORIZED') clearToken(); else target = 'app'; // offline: each page shows its own message
        }
      }
      if (live) setNext(target);
    })();
    return () => { live = false; clearTimeout(slowTimer); };
  }, []);

  useEffect(() => {
    if (phase !== 'splash' || !next || !introDone) return;
    setPhase(next);
    setFading(true);
  }, [phase, next, introDone]);

  const endIntro = useCallback(() => setIntroDone(true), []);
  const endFade = useCallback(() => setFading(false), []);
  const logout = useCallback(() => {
    clearToken();
    setExpired(false);
    navigate('/', { replace: true });
    setPhase('login');
  }, []);

  return (
    <>
      {phase === 'login' && <LoginPage expired={expired} onLoggedIn={() => { setExpired(false); setPhase('app'); }} />}
      {phase === 'app' && <Outlet onLogout={logout} />}
      {(phase === 'splash' || fading) && (
        <Splash waiting={introDone && !next} slow={slow} leaving={phase !== 'splash'} onIntroEnd={endIntro} onLeft={endFade} />
      )}
    </>
  );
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
