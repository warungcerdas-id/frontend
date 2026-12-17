import { ApiError } from './errors.js';
import { WAKE_TIMEOUT_MS } from './http.js';

export const createApiAuthService = (http) => ({
  async login(username, password) {
    const { data } = await http.post('/auth/login', { username, password });
    if (!data?.data?.token) throw new ApiError('SERVER');
    return data.data; // { token, user }
  },
  async me() {
    const { data } = await http.get('/auth/me');
    return data.data;
  },
  // Wakes the sleeping Render server. A cold start was measured at ~38 s, longer than
  // one 30 s attempt, so a timed-out first attempt is retried once.
  async wake() {
    try {
      await http.get('/health', { timeout: WAKE_TIMEOUT_MS });
    } catch (error) {
      if (error?.code !== 'TIMEOUT') throw error;
      await http.get('/health', { timeout: WAKE_TIMEOUT_MS });
    }
  },
});
