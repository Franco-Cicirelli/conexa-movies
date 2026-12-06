const { expect, it } = require('@jest/globals');
const { Reflector } = require('@nestjs/core');
const { JwtService } = require('@nestjs/jwt');
const { JwtGuard } = require('../dist/auth/guards/jwt.guard');
const { RoleGuard } = require('../dist/auth/guards/role.guard');
const { Public, RequireRole } = require('../dist/auth/guards/access');

function context(controller, request) {
  return {
    getClass: () => controller,
    getHandler: () => controller.prototype.handler,
    switchToHttp: () => ({ getRequest: () => request }),
  };
}

it('authenticates before applying exact role checks and bypasses public routes', async () => {
  class PublicController { handler() {} }
  class AdminController { handler() {} }

  Public()(PublicController);
  RequireRole('ADMIN')(AdminController);
  const jwt = new JwtService({ secret: 'guard-test-secret' });
  const auth = new JwtGuard(new Reflector(), jwt);
  const role = new RoleGuard(new Reflector());
  await expect(auth.canActivate(context(PublicController, {}))).resolves.toBe(true);
  await expect(auth.canActivate(context(AdminController, { headers: {} }))).rejects.toMatchObject({ status: 401 });
  for (const [userRole, expiresIn, allowed] of [['USER', 60, false], ['ADMIN', 60, true], ['ADMIN', -1, null]]) {
    const token = jwt.sign({ role: userRole, sub: 'test-user' }, { expiresIn });
    const ctx = context(AdminController, { headers: { authorization: `Bearer ${token}` } });
    if (allowed === null) {
      await expect(auth.canActivate(ctx)).rejects.toMatchObject({ status: 401 });
      continue;
    }
    await expect(auth.canActivate(ctx)).resolves.toBe(true);
    expect(role.canActivate(ctx)).toBe(allowed);
  }
});
