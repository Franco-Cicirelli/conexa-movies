const { expect, it } = require('@jest/globals');
const { api, adminToken, userToken } = require('./support/movies.cjs');

it('soft deletes a movie only as ADMIN and hides it from reads and writes', async () => {
  const admin = await adminToken();
  const user = await userToken();
  const { body } = await api.post('/movies').auth(admin, { type: 'bearer' }).send({ title: 'To delete' }).expect(201);
  const route = `/movies/${body.id}`;
  const { body: before } = await api.get('/movies?limit=100').expect(200);

  await api.delete(route).expect(401);
  await api.delete(route).auth(user, { type: 'bearer' }).expect(403);
  await api.delete('/movies/invalid').auth(admin, { type: 'bearer' }).expect(400);
  const response = await api.delete(route).auth(admin, { type: 'bearer' }).expect(204);
  expect(response.text).toBe('');
  await api.delete(route).auth(admin, { type: 'bearer' }).expect(404);
  await api.get(route).auth(user, { type: 'bearer' }).expect(404);
  await api.patch(route).auth(admin, { type: 'bearer' }).send({ title: 'New title' }).expect(404);
  const { body: after } = await api.get('/movies?limit=100').expect(200);
  expect(after.total).toBe(before.total - 1);
  expect(after.items.map(({ id }) => id)).not.toContain(body.id);
});
