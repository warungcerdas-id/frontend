import { ApiError } from './errors.js';
import { WAKE_TIMEOUT_MS } from './http.js';

export function createApiAuthService(http) {
  let waking = null; // one shared wake for the whole app; reset after a failure so the next call tries again
  return {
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
    // one 30 s attempt, so a timed-out first attempt is retried once. Other requests wait for it.
    wake() {
      if (!waking) {
        const ping = () => http.get('/health', { timeout: WAKE_TIMEOUT_MS, skipHold: true });
        waking = ping().catch((error) => { if (error?.code !== 'TIMEOUT') throw error; return ping(); });
        waking.catch(() => { waking = null; });
        http.holdUntil?.(waking);
      }
      return waking;
    },
  };
}
