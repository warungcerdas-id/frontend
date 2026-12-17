import { useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { Notice } from '../../components/ui/Form.jsx';
import { CameraIcon } from '../../components/ui/icons.jsx';
import Sheet from '../../components/ui/Sheet.jsx';

// Phones and tablets open their own camera app (capture attribute). Laptops ignore that attribute
// and would just show a file picker, so there "Ambil foto" opens a webcam preview instead.
const useNativeCamera = () =>
  typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia || window.matchMedia?.('(pointer: coarse)').matches;

/**
 * Two ways to get a photo: take() for the camera, pick() for a saved photo.
 * Render `nodes` once (hidden inputs and the webcam sheet). onFile gets an image File.
 */
export function usePhoto(onFile) {
  const camera = useRef(null);
  const gallery = useRef(null);
  const [webcam, setWebcam] = useState(false);

  const take = () => (useNativeCamera() ? camera.current.click() : setWebcam(true));
  const pick = () => gallery.current.click();
  const onChange = (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) onFile(file); };

  const nodes = (
    <>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden aria-label="Ambil foto dengan kamera" onChange={onChange} />
      <input ref={gallery} type="file" accept="image/*" hidden aria-label="Pilih foto dari galeri" onChange={onChange} />
      {webcam && (
        <WebcamSheet onClose={() => setWebcam(false)}
          onShot={(file) => { setWebcam(false); onFile(file); }}
          onGallery={() => { setWebcam(false); pick(); }} />
      )}
    </>
  );
  return { take, pick, nodes };
}

function cameraError(err) {
  if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') return 'Izin kamera ditolak. Izinkan kamera lewat ikon gembok di bilah alamat, atau pilih foto dari galeri.';
  if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError') return 'Kamera tidak ditemukan di perangkat ini. Pilih foto dari galeri.';
  if (err?.name === 'NotReadableError') return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, atau pilih foto dari galeri.';
  return 'Kamera belum bisa dibuka. Pilih foto dari galeri.';
}

function WebcamSheet({ onShot, onClose, onGallery }) {
  const video = useRef(null);
  const [state, setState] = useState({ status: 'starting' }); // starting | live | error

  useEffect(() => {
    let stream;
    let stopped = false;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((s) => {
        stream = s;
        if (stopped) { s.getTracks().forEach((t) => t.stop()); return; }
        video.current.srcObject = s;
        return video.current.play().then(() => setState({ status: 'live' }));
      })
      .catch((err) => { if (!stopped) setState({ status: 'error', message: cameraError(err) }); });
    return () => { stopped = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  function shoot() {
    const v = video.current;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d').drawImage(v, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) { setState({ status: 'error', message: 'Foto gagal diambil. Coba lagi, atau pilih foto dari galeri.' }); return; }
      onShot(new File([blob], `kamera-${Date.now()}.jpg`, { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.9);
  }

  return (
    <Sheet label="Ambil foto" onClose={onClose}>
      <h2 className="mb-3 text-[17px] font-semibold">Ambil foto</h2>
      <div className={`relative aspect-[4/3] overflow-hidden rounded-xl bg-ink ${state.status === 'error' ? 'hidden' : ''}`}>
        <video ref={video} muted playsInline className="size-full object-cover" />
        {state.status === 'starting' && <p role="status" className="absolute inset-0 grid place-items-center text-[13px] text-white/80">Membuka kamera…</p>}
      </div>
      {state.status === 'error' && <Notice tone="danger">{state.message}</Notice>}
      <div className="mt-3 space-y-2">
        {state.status !== 'error' && <Button onClick={shoot} disabled={state.status !== 'live'}><CameraIcon className="size-5" />Jepret</Button>}
        <Button variant="outline" onClick={onGallery}>Pilih dari galeri</Button>
        <Button variant="outline" onClick={onClose}>Batal</Button>
      </div>
    </Sheet>
  );
}
