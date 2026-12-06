const { expect, it } = require('@jest/globals');
const { randomUUID } = require('node:crypto');
const request = require('supertest');

it('registers a public USER, rejects extra fields and invalid input, and handles concurrent duplicates', async () => {
  const api = request(process.env.TEST_BASE_URL ?? 'http://localhost:3000');
  const email = `signup-${randomUUID()}@example.com`;
  const password = 'example-password';

  await api.post('/auth/signup').send({ email, password, role: 'ADMIN' }).expect(400);
  await api.post('/auth/signup').send({ email: 'invalid', password: 'short' }).expect(400);
  const responses = await Promise.all([
    api.post('/auth/signup').send({ email: `  ${email.toUpperCase()}  `, password }),
    api.post('/auth/signup').send({ email, password }),
  ]);

  expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
  expect(responses.find(({ status }) => status === 201).body).toEqual({
    id: expect.stringMatching(/^[0-9a-f-]{36}$/), email, role: 'USER',
  });
});
