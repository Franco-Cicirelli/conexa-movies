const { expect, it } = require('@jest/globals');
const { randomUUID } = require('node:crypto');
const { api, adminToken, userToken } = require('./support/movies.cjs');

it('edits only supplied fields and allows only ADMIN', async () => {
  const user = await userToken();
  const admin = await adminToken();
  const input = { title: 'Original title', director: 'Original director', releaseDate: '1977-05-25' };
  const { body: movie } = await api.post('/movies').auth(admin, { type: 'bearer' }).send(input).expect(201);
  const route = `/movies/${movie.id}`;
  const patch = (body) => api.patch(route).auth(admin, { type: 'bearer' }).send(body);

  await api.patch(route).send({ title: 'New' }).expect(401);
  await api.patch(route).auth(user, { type: 'bearer' }).send({ title: 'New' }).expect(403);
  for (const body of [{}, { title: null }, { customized: true }]) await patch(body).expect(400);
  await api.patch(`/movies/${randomUUID()}`).auth(admin, { type: 'bearer' }).send({ title: 'New' }).expect(404);
  const { body } = await patch({ title: 'New title', director: null }).expect(200);
  expect(body).toEqual({ ...movie, title: 'New title', director: null });
  await api.get(route).auth(user, { type: 'bearer' }).expect(200, body);
});
