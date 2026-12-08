export const createApiTransactionService = (http) => ({
  async create(body, idempotencyKey) {
    const { data } = await http.post('/transactions', body, { headers: { 'Idempotency-Key': idempotencyKey } });
    return data;
  },
  async summaryToday() {
    const date = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD waktu setempat
    const { data } = await http.get('/transactions/summary', { params: { date } });
    return data;
  },
});
