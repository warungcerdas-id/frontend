// Pengaturan pemilik. Backend belum punya endpoint pengaturan, jadi disimpan di perangkat ini.
const KEY = 'wc_settings';
export const DEFAULT_SETTINGS = { expDays: 30, minStock: 5 };

export function validateSettings({ expDays, minStock }) {
  const errors = {};
  if (!Number.isInteger(expDays) || expDays < 1 || expDays > 365) errors.expDays = 'Isi 1 sampai 365 hari.';
  if (!(minStock >= 0) || !Number.isFinite(minStock)) errors.minStock = 'Isi 0 atau lebih.';
  return errors;
}

export function getSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    const merged = { ...DEFAULT_SETTINGS, ...saved };
    return Object.keys(validateSettings(merged)).length ? DEFAULT_SETTINGS : merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** true bila tersimpan. false bila penyimpanan perangkat diblokir atau penuh. */
export function saveSettings(settings) {
  if (Object.keys(validateSettings(settings)).length) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
    return getSettings().expDays === settings.expDays;
  } catch {
    return false;
  }
}

// Hasil cek stok fisik terakhir, dipakai Dasbor ("Apakah stok sesuai rak?").
const CHECK_KEY = 'wc_last_check';
export function saveLastCheck(check) {
  try { localStorage.setItem(CHECK_KEY, JSON.stringify(check)); } catch { /* diabaikan */ }
}
export function getLastCheck() {
  try { return JSON.parse(localStorage.getItem(CHECK_KEY)); } catch { return null; }
}

// Photo scan: which catalog product each detected SKU belongs to, chosen by the owner.
// The backend has no SKU field yet, so the links live on this device (photo scan plan, Task 1).
const SCAN_LINKS_KEY = 'wc_scan_links';
export function getScanLinks() {
  try {
    const saved = JSON.parse(localStorage.getItem(SCAN_LINKS_KEY));
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}
/** true when saved. false when device storage is blocked or full. */
export function saveScanLink(sku, productId) {
  try {
    localStorage.setItem(SCAN_LINKS_KEY, JSON.stringify({ ...getScanLinks(), [sku]: String(productId) }));
    return true;
  } catch {
    return false;
  }
}

// Display preferences (text size, reduced motion). Device-only, applied right away, separate from the stock settings above.
const DISPLAY_KEY = 'wc_display';
export const TEXT_SIZES = [
  { id: 's', label: 'Kecil', zoom: 0.9 },
  { id: 'm', label: 'Normal', zoom: 1 },
  { id: 'l', label: 'Besar', zoom: 1.1 },
  { id: 'xl', label: 'Sangat besar', zoom: 1.2 },
];
export const DEFAULT_DISPLAY = { textSize: 'm', reduceMotion: false };

export function normalizeDisplay(saved) {
  const merged = { ...DEFAULT_DISPLAY, ...(saved && typeof saved === 'object' ? saved : {}) };
  return {
    textSize: TEXT_SIZES.some((s) => s.id === merged.textSize) ? merged.textSize : DEFAULT_DISPLAY.textSize,
    reduceMotion: merged.reduceMotion === true,
  };
}
export function getDisplay() {
  try { return normalizeDisplay(JSON.parse(localStorage.getItem(DISPLAY_KEY))); } catch { return DEFAULT_DISPLAY; }
}
/** Applies the preferences to the page. Safe to call before React renders. */
export function applyDisplay(display, root = globalThis.document?.documentElement) {
  if (!root) return;
  const { textSize, reduceMotion } = normalizeDisplay(display);
  root.style.setProperty('--text-zoom', String(TEXT_SIZES.find((s) => s.id === textSize).zoom));
  if (reduceMotion) root.dataset.motion = 'reduce'; else delete root.dataset.motion;
}
/** true when saved. The page is updated either way, so the change shows at once. */
export function saveDisplay(display) {
  const next = normalizeDisplay(display);
  applyDisplay(next);
  try { localStorage.setItem(DISPLAY_KEY, JSON.stringify(next)); return true; } catch { return false; }
}
