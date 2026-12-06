const { describe, expect, it, jest: jestApi } = require('@jest/globals');
const { verify } = require('argon2');
const { AuthService } = require('../dist/auth/auth.service');

describe('AuthService.signup', () => {
  it('hashes the password with Argon2id and returns only public fields', async () => {
    const email = 'demo@example.com';
    const password = 'example-password';
    const createRegularUser = jestApi.fn(async (_, passwordHash) => ({
      id: 'local-id', email, passwordHash, role: 'USER',
    }));
    const auth = new AuthService({ createRegularUser });

    await expect(auth.signup({ email, password })).resolves.toEqual({
      id: 'local-id', email, role: 'USER',
    });
    const [[savedEmail, passwordHash]] = createRegularUser.mock.calls;
    expect(savedEmail).toBe(email);
    expect(passwordHash).toMatch(/^\$argon2id\$/);
    await expect(verify(passwordHash, password)).resolves.toBe(true);
  });
});
