import terpalCanvas from '../../assets/brand/terpal-canvas.svg';
import terpalKunyit from '../../assets/brand/terpal-kunyit.svg';

// Renceng (hanging sachet strips) under the awning, with their slight resting tilt (Figma brand mark).
const RENCENG = [
  { left: 20, sachets: 3, tilt: '-2deg' },
  { left: 44, sachets: 4, tilt: '-1.5deg' },
  { left: 68, sachets: 5, tilt: '-2deg' },
];
const TERPAL = [terpalKunyit, terpalCanvas, terpalKunyit, terpalCanvas];

/** WarungCerdas mark: a shop awning with renceng hanging below. 104 x 115 px at scale 1. */
export function Awning({ className = '' }) {
  return (
    <div aria-hidden="true" className={`relative h-[115px] w-[104px] ${className}`}>
      <div className="absolute top-0 left-0 h-[9px] w-[104px] rounded-[4.5px] bg-kunyit" />
      {TERPAL.map((src, i) => (
        <img key={i} src={src} alt="" width="24" height="28" draggable="false"
          className="absolute top-2 h-7 w-6" style={{ left: 4 + 24 * i }} />
      ))}
      {RENCENG.map((r) => (
        <div key={r.left} className="absolute top-[30px] w-4 origin-top" style={{ left: r.left, height: 10 + 15 * r.sachets, rotate: r.tilt }}>
          <div className="relative size-full">
            <span className="absolute top-0 left-[7.25px] h-2.5 w-[1.5px] bg-canvas/80" />
            {Array.from({ length: r.sachets }, (_, k) => (
              <span key={k} className="absolute left-[1.5px] h-3 w-[13px] rounded-[2px] border border-ink bg-kunyit" style={{ top: 10 + 15 * k }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
