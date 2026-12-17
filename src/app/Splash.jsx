import { useEffect, useRef } from 'react';
import { Awning } from '../components/ui/Brand.jsx';
import { useMedia } from '../lib/useMedia.js';

/**
 * Opening screen (Figma "Splash v4", mobile and desktop). The intro plays once (about 4 s) while the app
 * wakes the server and checks the session. If the server is still waking after the intro, the bar turns
 * into a busy bar and a message explains the wait.
 * waiting = intro finished, session check not yet. leaving = fade out over the next screen (Figma: dissolve 350 ms).
 */
export default function Splash({ waiting = false, slow = false, leaving = false, onIntroEnd, onLeft }) {
  const reduce = useMedia('(prefers-reduced-motion: reduce)');
  const hold = useRef(null);

  // Reduced motion: no intro, show the finished mark and move on as soon as the session is known.
  useEffect(() => {
    if (!reduce) return undefined;
    const timer = setTimeout(onIntroEnd, 300);
    return () => clearTimeout(timer);
  }, [reduce, onIntroEnd]);
  useEffect(() => { if (leaving && reduce) onLeft(); }, [leaving, reduce, onLeft]);
  useEffect(() => () => clearTimeout(hold.current), []);

  const motion = !reduce;
  return (
    <div className={`fixed inset-0 z-50 grid place-items-center bg-ink px-6 text-white ${leaving ? 'pointer-events-none' : ''} ${leaving && motion ? 'animate-dissolve' : ''}`}
      onAnimationEnd={(e) => { if (e.target === e.currentTarget && leaving) onLeft(); }}>
      <div className="flex flex-col items-center pb-11 text-center lg:pb-20">
        <div className="h-[115px] w-[104px] lg:h-[184px] lg:w-[166.4px]">
          <Awning animated={motion} className="origin-top-left lg:scale-[1.6]" />
        </div>
        <h1 className={`mt-[26px] text-[32px]/[46px] font-semibold tracking-[-0.02em] lg:mt-10 lg:text-[48px]/[68px] ${motion ? 'animate-brand-text' : ''}`}>WarungCerdas</h1>
        <p className={`text-base text-white/70 lg:text-xl ${motion ? 'animate-brand-text' : ''}`}>Catat jualan dan stok, cepat.</p>
      </div>
      <div className="absolute inset-x-0 bottom-20 mx-auto w-30 lg:bottom-24 lg:w-50" role="status" aria-label="Memuat aplikasi">
        <div className="h-1 overflow-hidden rounded-full bg-white/18">
          {waiting
            ? <div className="h-full w-2/5 animate-slide rounded-full bg-kunyit" />
            : <div className={`h-full origin-left rounded-full bg-kunyit ${motion ? 'animate-progress' : ''}`}
                onAnimationEnd={() => { hold.current = setTimeout(onIntroEnd, 200); }} />}
        </div>
      </div>
      {waiting && slow && (
        <p className="absolute inset-x-6 bottom-10 text-center text-xs text-white/70 lg:bottom-14">Server sedang bangun. Bisa sampai 1 menit, mohon tunggu.</p>
      )}
    </div>
  );
}
