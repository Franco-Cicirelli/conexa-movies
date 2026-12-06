const { expect, it } = require('@jest/globals');
const { randomUUID } = require('node:crypto');
const { api, adminToken, userToken } = require('./support/movies.cjs');

it('creates manual movies only as ADMIN and validates descriptive fields', async () => {
  const title = `Manual ${randomUUID()}`;
  const user = await userToken();
  const admin = await adminToken();
  const create = (body) => api.post('/movies').auth(admin, { type: 'bearer' }).send(body);

  await api.post('/movies').send({ title }).expect(401);
  await api.post('/movies').auth(user, { type: 'bearer' }).send({ title }).expect(403);
  for (const body of [{ title: '   ' }, { title, releaseDate: '2025-02-30' }, { title, swapiUid: '1' }]) {
    await create(body).expect(400);
  }

  const { body } = await create({ title: ` ${title} `, releaseDate: '1977-05-25' }).expect(201);
  expect(body).toEqual({
    id: expect.any(String), title, releaseDate: '1977-05-25',
    director: null, producer: null, openingCrawl: null, episodeNumber: null,
  });
  await api.get(`/movies/${body.id}`).auth(user, { type: 'bearer' }).expect(200, body);
});
