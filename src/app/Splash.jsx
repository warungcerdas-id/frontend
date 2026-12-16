// Layar pembuka. Sambil tampil, aplikasi membangunkan server (cold start) dan memeriksa sesi.
export default function Splash({ slow = false }) {
  return (
    <main className="relative grid min-h-dvh place-items-center bg-ink px-6 text-white">
      <div className="flex flex-col items-center text-center">
        <svg viewBox="0 0 72 72" className="size-20" fill="none" aria-hidden="true">
          <path d="M8 28 16 10h40l8 18z" fill="#FFC21A" />
          <path d="M26 10l-3 18M36 10v18M46 10l3 18" stroke="#111513" strokeWidth="3" />
          <path d="M8 28q7 9 14 0 7 9 14 0 7 9 14 0 7 9 14 0z" fill="#FFC21A" />
          <path d="M13 38v24h46V38M30 62V48h12v14" stroke="#FFC21A" strokeWidth="3" strokeLinejoin="round" />
        </svg>
        <h1 className="mt-5 text-[28px] font-semibold tracking-[-0.03em]">WarungCerdas</h1>
        <p className="mt-1 text-[15px] text-white/70">Catat jualan dan stok, cepat.</p>
      </div>
      <div className="absolute inset-x-10 bottom-16 mx-auto max-w-xs" role="status" aria-label="Memuat aplikasi">
        <div className="h-1 overflow-hidden rounded-full bg-white/15"><div className="h-full w-2/5 animate-slide rounded-full bg-kunyit" /></div>
        {slow && <p className="mt-3 text-center text-xs text-white/70">Server sedang bangun. Bisa sampai 30 detik, mohon tunggu.</p>}
      </div>
    </main>
  );
}
