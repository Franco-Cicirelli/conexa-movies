const { expect, it } = require('@jest/globals');
const { randomUUID } = require('node:crypto');
const { Client } = require('pg');
const { api, adminToken, userToken } = require('./support/movies.cjs');

it('shows the detail only to USER and hides deleted movies', async () => {
  const user = await userToken();
  const admin = await adminToken();
  const db = new Client({
    connectionString: process.env.DATABASE_URL ?? 'postgresql://conexa:conexa@127.0.0.1:5433/conexa_test',
  });
  const id = randomUUID();
  await db.connect();
  try {
    await db.query("INSERT INTO movies (id, title, release_date, episode_number) VALUES ($1, 'A New Hope', '1977-05-25', 4)", [id]);
    const route = `/movies/${id}`;
    await api.get(route).expect(401);
    await api.get(route).auth('invalid-token', { type: 'bearer' }).expect(401);
    await api.get(route).auth(admin, { type: 'bearer' }).expect(403);
    const response = await api.get(route).auth(user, { type: 'bearer' }).expect(200);
    expect(response.body).toEqual({
      id, title: 'A New Hope', releaseDate: '1977-05-25',
      director: null, producer: null, openingCrawl: null, episodeNumber: 4,
    });
    await api.get('/movies/not-a-uuid').auth(user, { type: 'bearer' }).expect(400);
    await db.query('UPDATE movies SET deleted_at = now() WHERE id = $1', [id]);
    await api.get(route).auth(user, { type: 'bearer' }).expect(404);
  } finally {
    await db.query('DELETE FROM movies WHERE id = $1', [id]);
    await db.end();
  }
});
