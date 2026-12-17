const env = import.meta.env ?? {};

// Data tiruan hanya dipakai bila diminta, supaya produksi tidak diam-diam memakainya.
export const USE_MOCK = env.VITE_USE_MOCK === 'true';
export const API_BASE_URL = env.VITE_API_BASE_URL ?? '/api/v1';
// Layanan deteksi foto (YOLO, Hugging Face Space). Publik dan tanpa login, jadi TIDAK memakai token pemilik.
// Wajib diisi lewat env (AGENTS.md aturan 5). Tanpa nilai, scan menolak dengan pesan jelas, tidak menebak alamat.
export const AI_BASE_URL = env.VITE_AI_BASE_URL;
