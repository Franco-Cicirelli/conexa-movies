import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../users/user.entity';
import { AuthenticatedRequest, REQUIRED_ROLE } from './access';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const role = this.reflector.getAllAndOverride<UserRole>(REQUIRED_ROLE, [
      context.getHandler(), context.getClass(),
    ]);
    return role === undefined || context.switchToHttp().getRequest<AuthenticatedRequest>().user?.role === role;
  }
}
