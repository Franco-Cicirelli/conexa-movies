import {
  applyDecorators, CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable,
  SetMetadata, UnauthorizedException, UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ApiTooManyRequestsResponse } from '@nestjs/swagger';
import type { Response } from 'express';
import { isIP } from 'node:net';
import type { AuthenticatedRequest } from '../auth/guards/access';
import { RateLimiter, RateLimitPolicy } from './rate-limiter';

const POLICY = 'rateLimitPolicy';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly limiter: RateLimiter,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const policy = this.reflector.get<RateLimitPolicy>(POLICY, context.getHandler());
    if (!policy) return true;

    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const key = policy === 'sync' ? request.user?.sub : this.clientIp(request);
    if (!key) throw new UnauthorizedException();

    const retryAfter = this.limiter.consume(policy, key);
    if (retryAfter === undefined) return true;

    http.getResponse<Response>().setHeader('Retry-After', retryAfter);
    throw new HttpException('Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
  }

  private clientIp(request: AuthenticatedRequest): string {
    // Enable only when every request comes through the Heroku Common Runtime router.
    if (this.config.get<string>('RATE_LIMIT_TRUST_HEROKU_ROUTER') === 'true') {
      const header = request.headers['x-forwarded-for'];
      const rightmost = typeof header === 'string' ? header.split(',').at(-1)?.trim() : undefined;
      if (rightmost && isIP(rightmost)) return rightmost;
    }
    return request.socket.remoteAddress ?? 'unknown';
  }
}

export function RateLimit(policy: RateLimitPolicy) {
  return applyDecorators(
    SetMetadata(POLICY, policy),
    UseGuards(RateLimitGuard),
    ApiTooManyRequestsResponse({
      description: 'Rate limit exceeded',
      headers: { 'Retry-After': { description: 'Seconds before retry', schema: { type: 'integer', minimum: 1 } } },
    }),
  );
}
