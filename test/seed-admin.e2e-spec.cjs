const { expect, it } = require('@jest/globals');
const { execFile } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { promisify } = require('node:util');
const { api } = require('./support/movies.cjs');

const run = promisify(execFile);

it('refuses to elevate an existing USER when seeding an administrator', async () => {
  const email = `seed-conflict-${randomUUID()}@example.com`;
  const password = 'example-password';
  await api.post('/auth/signup').send({ email, password }).expect(201);

  await expect(run(process.execPath, ['dist/users/seed-admin.js'], {
    env: {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL ?? 'postgresql://conexa:conexa@127.0.0.1:5433/conexa_test',
      ADMIN_EMAIL: email,
      ADMIN_PASSWORD: password,
    },
  })).rejects.toMatchObject({ code: 1, stderr: expect.stringContaining('regular user') });
});
