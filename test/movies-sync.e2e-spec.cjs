const { afterAll, beforeAll, expect, it } = require('@jest/globals');
const { NestFactory } = require('@nestjs/core');
const { randomUUID } = require('node:crypto');
const { createServer } = require('node:http');
const { Client } = require('pg');
const request = require('supertest');
const { adminToken, userToken } = require('./support/movies.cjs');
const { film } = require('./support/swapi.cjs');

let server;
let app;
let api;
let db;
let response;
const toUid = () => BigInt(`0x${randomUUID().replaceAll('-', '')}`).toString();
const uids = [toUid(), toUid(), toUid(), toUid()];

beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url !== '/api/films') {
      res.writeHead(404).end();
      return;
    }
    if (response.onRequest) {
      response.onRequest();
      return;
    }
    res.writeHead(response.status ?? 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(response.body));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  process.env.SWAPI_BASE_URL = `http://127.0.0.1:${server.address().port}/api`;
  process.env.DATABASE_URL ??= 'postgresql://conexa:conexa@127.0.0.1:5433/conexa_test';
  db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();

  const { AppModule } = require('../dist/app.module');
  app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  await app.listen(0, '127.0.0.1');
  api = request(await app.getUrl());
});

afterAll(async () => {
  if (app) await app.close();
  if (db) {
    await db.query('DELETE FROM movies WHERE swapi_uid = ANY($1)', [uids]);
    await db.end();
  }
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

it('syncs atomically and idempotently without overwriting edits or resurrecting deletions', async () => {
  const [regular, customized, removed] = uids;
  const admin = await adminToken();
  const user = await userToken();
  const sync = () => api.post('/movies/sync').auth(admin, { type: 'bearer' });

  await api.post('/movies/sync').expect(401);
  await api.post('/movies/sync').auth(user, { type: 'bearer' }).expect(403);
  response = { body: { result: [film(regular), film(customized), film(removed)] } };
  const results = await Promise.all([sync().expect(200), sync().expect(200)]);
  expect(results.map(({ body }) => body.received)).toEqual([3, 3]);
  expect(results.map(({ body }) => body.applied).sort()).toEqual([0, 3]);
  await sync().expect(200, { received: 3, applied: 0 });

  const { rows } = await db.query('SELECT id, swapi_uid FROM movies WHERE swapi_uid = ANY($1)', [uids]);
  const idFor = (uid) => rows.find(({ swapi_uid }) => swapi_uid === uid).id;
  await api.patch(`/movies/${idFor(customized)}`).auth(admin, { type: 'bearer' })
    .send({ title: 'Edited locally' }).expect(200);
  await api.delete(`/movies/${idFor(removed)}`).auth(admin, { type: 'bearer' }).expect(204);

  response = { body: { result: [film(regular, 'Updated remotely'), film(customized, 'Remote edit'), film(removed, 'Remote edit')] } };
  await sync().expect(200, { received: 3, applied: 1 });
  await sync().expect(200, { received: 3, applied: 0 });
  const detail = (uid) => api.get(`/movies/${idFor(uid)}`).auth(user, { type: 'bearer' });
  expect((await detail(regular).expect(200)).body.title).toBe('Updated remotely');
  expect((await detail(customized).expect(200)).body.title).toBe('Edited locally');
  await detail(removed).expect(404);
});

it('returns 502 or 504 without modifying the catalog or taking local reads offline', async () => {
  const admin = await adminToken();
  const sync = () => api.post('/movies/sync').auth(admin, { type: 'bearer' });
  const uid = uids[3];
  response = { body: { result: [film(uid), film(uid)] } };
  await sync().expect(502);
  expect((await db.query('SELECT id FROM movies WHERE swapi_uid = $1', [uid])).rows).toEqual([]);
  response = { status: 503, body: { message: 'Unavailable' } };
  await sync().expect(502);
  const pending = new Promise((onRequest) => { response = { onRequest }; });
  await Promise.all([sync().expect(504), pending.then(() => api.get('/movies').expect(200))]);
  let called = false;
  response = { onRequest: () => { called = true; } };
  await sync().expect(503);
  expect(called).toBe(false);
  const metrics = await api.get('/internal/metrics').auth(admin, { type: 'bearer' }).expect(200);
  expect(metrics.body.sync.requests['502'].count).toBe(2);
  expect(metrics.body.sync.requests['504'].count).toBe(1);
}, 12000);
