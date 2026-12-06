const { expect, it } = require('@jest/globals');
const request = require('supertest');

it('lists movies without credentials and validates pagination', async () => {
  const api = request(process.env.TEST_BASE_URL ?? 'http://localhost:3000');
  const response = await api.get('/movies').expect(200);
  expect(response.body).toEqual({ items: expect.any(Array), page: 1, limit: 20, total: expect.any(Number) });
  const page = await api.get('/movies?page=2&limit=1').expect(200);
  expect(page.body).toMatchObject({ page: 2, limit: 1 });
  for (const query of ['page=0', 'limit=101', 'page=1.5', 'limit=1&limit=2', 'extra=1']) {
    await api.get(`/movies?${query}`).expect(400);
  }
});
