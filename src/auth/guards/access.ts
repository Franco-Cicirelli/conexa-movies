import { SetMetadata } from '@nestjs/common';
import type { Request } from 'express';
import { UserRole } from '../../users/user.entity';

export const PUBLIC_ROUTE = 'publicRoute';
export const REQUIRED_ROLE = 'requiredRole';
export const Public = () => SetMetadata(PUBLIC_ROUTE, true);
export const RequireRole = (role: UserRole) => SetMetadata(REQUIRED_ROLE, role);

export interface AuthenticatedRequest extends Request {
  user?: { sub: string; role: UserRole };
}
