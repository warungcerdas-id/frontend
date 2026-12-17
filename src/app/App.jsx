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

const INTRO_KEY = 'wc_intro_seen';
const introSeen = () => { try { return sessionStorage.getItem(INTRO_KEY) === '1'; } catch { return false; } };
const markIntroSeen = () => { try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* private mode: replay next time */ } };

function Root() {
  // The splash covers the Render cold start (~38 s) when the app is first opened. It plays once per
  // browser tab: a refresh during the shift opens straight away, so the till is never held up.
  // No valid session = Login first, mock mode too, so the shop's data never shows before signing in.
  const [intro] = useState(() => !introSeen());
  const [phase, setPhase] = useState(() => (intro ? 'splash' : getToken() ? 'app' : 'login')); // splash | login | app
  const [next, setNext] = useState(null); // where the splash goes once the session is known
  const [introDone, setIntroDone] = useState(false);
  const [fading, setFading] = useState(false); // splash fading out over the next screen
  const [slow, setSlow] = useState(false);
  const [expired, setExpired] = useState(false);
  const [user, setUser] = useState(null); // { name, username } for the desktop sidebar profile

  useEffect(() => onUnauthorized(() => { setExpired(true); setPhase('login'); }), []);

  // Wake the server and check a saved session. API requests wait for the wake, so their 15 s timeout
  // starts once the server is up. With the splash, it waits for both; without, it runs in the background.
  useEffect(() => {
    let live = true;
    const slowTimer = intro ? setTimeout(() => live && setSlow(true), 4000) : null;
    (async () => {
      const waking = api.auth.wake().catch(() => {});
      if (intro) await waking;
      let target = 'login';
      if (getToken()) {
        try { setUser(await api.auth.me()); target = 'app'; } catch (err) {
          if (err.code === 'UNAUTHORIZED') clearToken(); else target = 'app'; // offline: each page shows its own message
        }
      }
      if (!live) return;
      if (intro) setNext(target);
      else if (target === 'login') setPhase('login');
    })();
    return () => { live = false; clearTimeout(slowTimer); };
  }, [intro]);

  useEffect(() => {
    if (phase !== 'splash' || !next || !introDone) return;
    markIntroSeen();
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
      {phase === 'login' && <LoginPage expired={expired} onLoggedIn={(signedIn) => { setExpired(false); setUser(signedIn ?? null); setPhase('app'); }} />}
      {phase === 'app' && <Outlet user={user} onLogout={logout} />}
      {(phase === 'splash' || fading) && (
        <Splash waiting={introDone && !next} slow={slow} leaving={phase !== 'splash'} onIntroEnd={endIntro} onLeft={endFade} />
      )}
    </>
  );
}

function Outlet({ user, onLogout }) {
  const { path, query } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [path]);
  const match = matchRoute(routes, path);

  if (!match) {
    return (
      <div className="lg:pl-24 xl:pl-60">
        <NavRail user={user} onLogout={onLogout} />
        <main className="mx-auto max-w-md space-y-3 px-4 pt-16">
          <Message title="Halaman tidak ketemu" text="Alamat ini tidak ada di WarungCerdas." actionLabel="Ke Kasir" onAction={() => navigate('/', { replace: true })} />
        </main>
      </div>
    );
  }
  const { route, params } = match;
  const Page = route.component;
  return (
    <div className="lg:pl-24 xl:pl-60">
      <NavRail user={user} onLogout={onLogout} />
      <Page key={path} params={params} query={query} onLogout={onLogout} />
      {route.tab && <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md lg:hidden"><BottomNav /></div>}
    </div>
  );
}
