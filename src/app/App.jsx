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

export default function App() {
  return <ToastProvider><Root /></ToastProvider>;
}

function Root() {
  // No splash screen: a POS has to open at once. No saved session = Login first, mock mode too,
  // so the shop's data never shows before signing in.
  const [phase, setPhase] = useState(() => (getToken() ? 'app' : 'login')); // login | app
  const [expired, setExpired] = useState(false);

  useEffect(() => onUnauthorized(() => { setExpired(true); setPhase('login'); }), []);

  // Wake the Render server in the background (cold start ~38 s); API requests wait for it, so their
  // 15 s timeout starts once it is up. A saved session is checked once: a rejected token returns to Login.
  useEffect(() => {
    api.auth.wake().catch(() => {});
    if (!getToken()) return;
    api.auth.me().catch((err) => {
      if (err.code !== 'UNAUTHORIZED') return; // offline: each page shows its own message
      clearToken();
      setPhase('login');
    });
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setExpired(false);
    navigate('/', { replace: true });
    setPhase('login');
  }, []);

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
