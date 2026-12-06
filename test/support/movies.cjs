const { randomUUID } = require('node:crypto');
const request = require('supertest');

const api = request(process.env.TEST_BASE_URL ?? 'http://localhost:3000');

async function userToken() {
  const credentials = { email: `movie-user-${randomUUID()}@example.com`, password: 'movie-user-password' };
  await api.post('/auth/signup').send(credentials).expect(201);
  return login(credentials);
}

async function adminToken() {
  return login({
    email: process.env.ADMIN_EMAIL ?? 'endpoint-tests@example.com',
    password: process.env.ADMIN_PASSWORD ?? 'endpoint-tests-password',
  });
}

async function login(credentials) {
  const { body } = await api.post('/auth/login').send(credentials).expect(200);
  return body.accessToken;
}

module.exports = { api, userToken, adminToken };
