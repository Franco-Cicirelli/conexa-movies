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

it('uses one cold load for a concurrent burst on the same page', async () => {
  const admin = await adminToken();
  const metrics = async () => (await api.get('/internal/metrics').auth(admin, { type: 'bearer' }).expect(200)).body.movieListCache;
  const before = await metrics();
  const responses = await Promise.all(Array.from({ length: 20 }, () => api.get('/movies?page=123456&limit=1').expect(200)));
  expect(responses.every((response) => response.text === responses[0].text)).toBe(true);
  const after = await metrics();
  expect(after.miss - before.miss).toBe(1);
  expect(after.hit + after.joined - before.hit - before.joined).toBe(19);
});
