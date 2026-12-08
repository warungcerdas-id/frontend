const env = import.meta.env ?? {};

// Data tiruan hanya dipakai bila diminta, supaya produksi tidak diam-diam memakainya.
export const USE_MOCK = env.VITE_USE_MOCK === 'true';
export const API_BASE_URL = env.VITE_API_BASE_URL ?? '/api/v1';
