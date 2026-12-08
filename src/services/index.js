import { API_BASE_URL, USE_MOCK } from './config.js';
import { createHttp } from './http.js';
import { createMockApi } from './mock/mockApi.js';
import { createApiProductService } from './productService.js';
import { createApiTransactionService } from './transactionService.js';

function createApi() {
  if (USE_MOCK) {
    const scenario = new URLSearchParams(globalThis.location?.search).get('mock');
    return createMockApi({ scenario });
  }
  const http = createHttp(API_BASE_URL);
  return { products: createApiProductService(http), transactions: createApiTransactionService(http) };
}

export const api = createApi();
