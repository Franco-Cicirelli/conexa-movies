const { expect, it } = require('@jest/globals');
const { api, adminToken, userToken } = require('./support/movies.cjs');

it('measures HTTP by route template and restricts snapshots to admins', async () => {
  const user = await userToken();
  const admin = await adminToken();
  await api.get('/internal/metrics').expect(401);
  await api.get('/internal/metrics').auth(user, { type: 'bearer' }).expect(403);
  const response = await api.get('/movies/invalid-id').auth(user, { type: 'bearer' }).expect(400);
  expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  const { body } = await api.get('/internal/metrics').auth(admin, { type: 'bearer' }).expect(200);
  expect(body.http['GET /movies/:id 400'].count).toBeGreaterThan(0);
  expect(JSON.stringify(body)).not.toContain('invalid-id');
});
