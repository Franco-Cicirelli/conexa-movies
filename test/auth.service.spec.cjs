const { describe, expect, it, jest: jestApi } = require('@jest/globals');
const { verify } = require('argon2');
const { JwtService } = require('@nestjs/jwt');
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

describe('AuthService.login', () => {
  it('signs the stored identity and role with the configured expiry', async () => {
    const email = 'admin@example.com';
    const password = 'example-password';
    const { hash } = require('argon2');
    const user = { id: 'admin-id', role: 'ADMIN', passwordHash: await hash(password) };
    const config = { secret: 'local-test-secret', ttlSeconds: 240 };
    const jwt = new JwtService({ secret: config.secret });
    const auth = new AuthService({ findForLogin: async () => user }, jwt, config);

    const result = await auth.login({ email, password });
    const claims = jwt.verify(result.accessToken);
    expect(claims).toMatchObject({ sub: user.id, role: 'ADMIN' });
    expect(claims.exp - claims.iat).toBe(240);
    expect(result).toMatchObject({ tokenType: 'Bearer', expiresIn: 240 });
  });
});
