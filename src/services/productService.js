import { ApiError } from './errors.js';

export const createApiProductService = (http) => ({
  async list() {
    const { data } = await http.get('/products');
    if (!Array.isArray(data)) throw new ApiError('SERVER');
    return data;
  },
});
