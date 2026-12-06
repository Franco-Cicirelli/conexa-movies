import { Controller, Get, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { RequireRole } from '../auth/guards/access';
import { UserRole } from '../users/user.entity';
import { ApiMetrics } from './api-metrics';
import { RequestTelemetry } from './request-telemetry';

@ApiExcludeController()
@Controller('internal/metrics')
class MetricsController {
  constructor(private readonly metrics: ApiMetrics) {}

  @Get()
  @RequireRole(UserRole.Admin)
  snapshot() {
    return this.metrics.snapshot();
  }
}

@Module({
  controllers: [MetricsController],
  providers: [ApiMetrics],
  exports: [ApiMetrics],
})
export class ObservabilityModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestTelemetry).forRoutes('{*path}');
  }
}
