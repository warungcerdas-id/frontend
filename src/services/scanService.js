import axios from 'axios';
import { AI_BASE_URL } from './config.js';
import { ApiError } from './errors.js';

export const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED = /^image\/(jpeg|png|webp|heic|heif)$/i;
const MAX_SIDE = 1280;

/** Perkecil foto besar di perangkat supaya unggahan cepat (disarankan kontrak AI). Gagal memperkecil = kirim apa adanya. */
async function shrink(file) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 2 * 1024 * 1024) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function validateImage(file) {
  if (!file) return 'Pilih foto dulu.';
  if (!ALLOWED.test(file.type)) return 'Pakai foto berformat JPG, PNG, WebP, atau HEIC.';
  if (file.size > MAX_BYTES) return 'Foto lebih dari 15 MB. Ambil ulang dengan resolusi lebih kecil.';
  return null;
}

// Instance terpisah: layanan AI publik, jangan pernah mengirim token login pemilik ke sana.
export const AI_NOT_SET = 'Layanan hitung foto belum diatur. Catat manual lewat Stok masuk.';

export function createApiScanService(baseURL = AI_BASE_URL) {
  if (!baseURL) {
    // Deploy or .env without VITE_AI_BASE_URL: fail loudly instead of calling a guessed address.
    console.error('VITE_AI_BASE_URL is not set, so photo scan is off.');
    return {
      async wake() {},
      async detect() { throw new ApiError('VALIDATION', { message: AI_NOT_SET }); },
    };
  }
  const http = axios.create({ baseURL, timeout: 30000 });

  const toError = (error) => {
    const status = error.response?.status;
    if (!error.response) return new ApiError(error.code === 'ECONNABORTED' ? 'TIMEOUT' : 'NETWORK');
    if (status === 503) return new ApiError('TIMEOUT');
    if (status === 400 || status === 413 || status === 422) return new ApiError('VALIDATION');
    return new ApiError('SERVER');
  };

  return {
    // Bangunkan Space yang tidur (bisa 20-30 detik) saat halaman scan dibuka.
    async wake() {
      try { await http.get('/health'); } catch { /* percobaan berikutnya yang menentukan */ }
    },
    async detect(file) {
      const invalid = validateImage(file);
      if (invalid) throw new ApiError('VALIDATION', { message: invalid });
      const body = new FormData();
      body.append('file', await shrink(file), file.name || 'foto.jpg');
      let lastError;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          const { data } = await http.post('/predict', body);
          return {
            total: Number(data.total_items ?? 0),
            items: (data.items ?? []).map((i) => ({ sku: i.sku, name: i.display_name, amount: Number(i.amount) })),
            image: data.annotated_image_base64 ?? null,
          };
        } catch (error) {
          lastError = toError(error);
          // 503 = model baru bangun. Coba lagi beberapa detik kemudian, sesuai kontrak.
          if (lastError.code !== 'TIMEOUT' || attempt === 2) break;
          await wait(4000);
        }
      }
      throw lastError;
    },
  };
}

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Cocokkan nama dari model ("Aqua Botol 600ml") dengan produk di katalog. Tidak menebak kalau ragu. */
export function matchProduct(name, products) {
  const target = norm(name);
  const exact = products.filter((p) => norm(p.name) === target);
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return null;
  const partial = products.filter((p) => norm(p.name) && (target.includes(norm(p.name)) || norm(p.name).includes(target)));
  return partial.length === 1 ? partial[0] : null;
}

/**
 * The 8 products the detector knows (AI contract section 2). `sku` is the stable key,
 * `name` is the contract's display_name. Shown to the owner so the beta's limits are clear.
 */
export const KNOWN_SKUS = [
  { sku: 'aqua_botol_600ml', name: 'Aqua Botol 600ml' },
  { sku: 'bear_brand_susu_steril_189ml', name: 'Bear Brand Susu Steril 189ml' },
  { sku: 'indomie_mi_goreng_85g', name: 'Indomie Mi Goreng 85g' },
  { sku: 'indomie_rasa_soto_mie_70g', name: 'Indomie Rasa Soto Mie 70g' },
  { sku: 'le_minerale_botol_600ml', name: 'Le Minerale Botol 600ml' },
  { sku: 'mie_sedaap_goreng_90g', name: 'Mie Sedaap Goreng 90g' },
  { sku: 'teh_pucuk_harum_350ml', name: 'Teh Pucuk Harum 350ml' },
  { sku: 'ultra_milk_uht_cokelat_200ml', name: 'Ultra Milk UHT Cokelat 200ml' },
];

/**
 * Product for one detected item. A link the owner saved (sku -> product id) wins;
 * a link to a product that no longer exists is ignored. Otherwise match by name, without guessing.
 */
export function findProduct(item, products, links = {}) {
  const linked = links[item.sku];
  if (linked !== undefined && linked !== null) {
    const product = products.find((p) => String(p.id) === String(linked));
    if (product) return product;
  }
  return matchProduct(item.name, products);
}
