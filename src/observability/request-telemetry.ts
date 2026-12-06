import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { ApiMetrics } from './api-metrics';
import { requestContext } from './request-context';

const methods = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);

@Injectable()
export class RequestTelemetry implements NestMiddleware {
  private readonly logger = new Logger(RequestTelemetry.name);

  constructor(private readonly metrics: ApiMetrics) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = randomUUID();
    const startedAt = performance.now();
    res.setHeader('X-Request-Id', requestId);
    res.once('finish', () => {
      const path: unknown = req.route?.path;
      const route = typeof path === 'string' ? path : 'unmatched';
      const method = methods.has(req.method) ? req.method : 'OTHER';
      const status = res.statusCode;
      const durationMs = performance.now() - startedAt;
      this.metrics.request(method, route, status, durationMs);
      this.logger.log({ event: 'http.request', requestId, method, route, status, durationMs });
    });
    requestContext.run(requestId, next);
  }
}
