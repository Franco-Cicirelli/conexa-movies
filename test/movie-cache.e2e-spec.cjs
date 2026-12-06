const { expect, it } = require('@jest/globals');
const { api, adminToken } = require('./support/movies.cjs');

it('serves repeated pages from cache and reflects committed catalog mutations', async () => {
  const admin = await adminToken();
  const auth = { type: 'bearer' };
  const path = '/movies?page=1&limit=7';
  const first = await api.get(path).expect(200);
  await api.get(path).expect(200, first.body);
  const metrics = await api.get('/internal/metrics').auth(admin, auth).expect(200);
  expect(metrics.body.movieListCache.hit).toBeGreaterThan(0);
  const { body: movie } = await api.post('/movies').auth(admin, auth).send({ title: 'Cache test' }).expect(201);
  const page = await api.get(path).expect(200);
  expect(page.body.total).toBe(first.body.total + 1);
  await api.delete(`/movies/${movie.id}`).auth(admin, auth).expect(204);
  await api.get(path).expect(200, first.body);
});
