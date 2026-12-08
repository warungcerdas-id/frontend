import axios from 'axios';
import { ApiError } from './errors.js';

function toApiError(error) {
  const { response, code } = error;
  if (!response) return new ApiError(code === 'ECONNABORTED' || code === 'ETIMEDOUT' ? 'TIMEOUT' : 'NETWORK');
  const { status, data } = response;
  if (status === 401) return new ApiError('UNAUTHORIZED');
  if (status === 409 && data?.code) return new ApiError(data.code, { details: data.details, transaction: data.transaction });
  if (status === 400 || status === 422) return new ApiError('VALIDATION', { details: data?.details });
  return new ApiError('SERVER');
}

export function createHttp(baseURL) {
  const http = axios.create({ baseURL, timeout: 10000 });
  http.interceptors.request.use((config) => {
    // Asumsi: halaman login menyimpan token di sini. Perlu disepakati dengan pemilik modul login.
    const token = globalThis.localStorage?.getItem('wc_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  http.interceptors.response.use((r) => r, (e) => Promise.reject(toApiError(e)));
  return http;
}
