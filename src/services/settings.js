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
