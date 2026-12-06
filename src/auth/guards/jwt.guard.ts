import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../../users/user.entity';
import { AuthenticatedRequest, PUBLIC_ROUTE } from './access';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [context.getHandler(), context.getClass()])) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = /^Bearer (\S+)$/i.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException();

    try {
      const { sub, role, exp } = await this.jwt.verifyAsync<{ sub: unknown; role: unknown; exp: unknown }>(
        token, { algorithms: ['HS256'] },
      );
      if (typeof sub !== 'string' || !sub || typeof exp !== 'number' ||
        (role !== UserRole.User && role !== UserRole.Admin)) {
        throw new UnauthorizedException();
      }
      request.user = { sub, role };
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
