const { expect, it } = require('@jest/globals');
const { randomUUID } = require('node:crypto');
const { Client } = require('pg');
const { api } = require('./support/movies.cjs');

it('orders by creation time and UUID, hides deleted rows, and returns summary fields only', async () => {
  const [first, second, third, removed] = Array.from({ length: 4 }, () => randomUUID()).sort();
  const ids = [first, second, third, removed];
  const db = new Client({
    connectionString: process.env.DATABASE_URL ?? 'postgresql://conexa:conexa@127.0.0.1:5433/conexa_test',
  });
  await db.connect();
  try {
    await db.query(`
      INSERT INTO movies (id, title, created_at, release_date, director, deleted_at)
      VALUES ($3, 'Third', '1900-01-02', NULL, NULL, NULL),
             ($2, 'Second', '1900-01-01', NULL, NULL, NULL),
             ($1, 'First', '1900-01-01', '1977-05-25', 'not public', NULL),
             ($4, 'Deleted', '1899-12-31', NULL, NULL, now())
    `, ids);
    const { body: pageOne } = await api.get('/movies?limit=2').expect(200);
    const { body: pageTwo } = await api.get('/movies?limit=2&page=2').expect(200);
    expect(pageOne.items).toEqual([
      { id: first, title: 'First', releaseDate: '1977-05-25' },
      { id: second, title: 'Second', releaseDate: null },
    ]);
    expect(pageTwo.items[0]).toEqual({ id: third, title: 'Third', releaseDate: null });
    expect(pageTwo.total).toBe(pageOne.total);
  } finally {
    await db.query('DELETE FROM movies WHERE id = ANY($1)', [ids]);
    await db.end();
  }
});
