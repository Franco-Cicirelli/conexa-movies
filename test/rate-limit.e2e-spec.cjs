const { expect, it } = require('@jest/globals');
const { NestFactory } = require('@nestjs/core');
const request = require('supertest');

it('ignores forged forwarded IPs in direct mode and returns Retry-After', async () => {
  process.env.AUTH_RATE_LIMIT_PER_MINUTE = '1';
  process.env.RATE_LIMIT_TRUST_HEROKU_ROUTER = 'false';
  const { AppModule } = require('../dist/app.module');
  const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  try {
    await app.listen(0, '127.0.0.1');
    const api = request(await app.getUrl());
    await api.post('/auth/login').set('X-Forwarded-For', '203.0.113.1').send({}).expect(400);
    const response = await api.post('/auth/login').set('X-Forwarded-For', '203.0.113.2').send({}).expect(429);
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
    await api.post('/auth/signup').send({}).expect(400);
  } finally {
    await app.close();
  }
});

it('uses only the address appended by the router in explicit Heroku mode', async () => {
  process.env.AUTH_RATE_LIMIT_PER_MINUTE = '1';
  process.env.RATE_LIMIT_TRUST_HEROKU_ROUTER = 'true';
  const { AppModule } = require('../dist/app.module');
  const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
  try {
    await app.listen(0, '127.0.0.1');
    const api = request(await app.getUrl());
    await api.post('/auth/login').set('X-Forwarded-For', '203.0.113.1, 198.51.100.2').send({}).expect(400);
    await api.post('/auth/login').set('X-Forwarded-For', '203.0.113.3, 198.51.100.2').send({}).expect(429);
    await api.post('/auth/login').set('X-Forwarded-For', '203.0.113.3, 198.51.100.4').send({}).expect(400);
  } finally {
    await app.close();
  }
});
