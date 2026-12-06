const { expect, it } = require('@jest/globals');
const { JwtService } = require('@nestjs/jwt');
const { randomUUID } = require('node:crypto');
const request = require('supertest');

it('issues a JWT for valid credentials and returns the same 401 for invalid credentials', async () => {
  const api = request(process.env.TEST_BASE_URL ?? 'http://localhost:3000');
  const email = `login-${randomUUID()}@example.com`;
  const password = 'example-password';
  const signup = await api.post('/auth/signup').send({ email, password }).expect(201);

  const { body } = await api.post('/auth/login')
    .send({ email: `  ${email.toUpperCase()}  `, password })
    .expect(200);
  expect(body).toEqual({
    accessToken: expect.any(String),
    tokenType: 'Bearer',
    expiresIn: expect.any(Number),
  });
  const jwt = new JwtService();
  const claims = process.env.JWT_SECRET
    ? jwt.verify(body.accessToken, { secret: process.env.JWT_SECRET })
    : jwt.decode(body.accessToken);
  expect(claims).toMatchObject({ sub: signup.body.id, role: 'USER' });
  expect(claims.exp - claims.iat).toBe(body.expiresIn);

  const wrong = await api.post('/auth/login').send({ email, password: 'wrong-password' }).expect(401);
  const missing = await api.post('/auth/login')
    .send({ email: `missing-${email}`, password }).expect(401);
  expect(missing.body).toEqual(wrong.body);
  await api.post('/auth/login').send({ email, password, role: 'ADMIN' }).expect(400);
});
