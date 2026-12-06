import { HttpException, Injectable, Logger } from '@nestjs/common';
import { ApiMetrics } from '../observability/api-metrics';
import { requestContext } from '../observability/request-context';
import { SwapiClient } from '../swapi/swapi.client';
import { SyncResultDto } from './dto/sync-result.dto';
import { MovieListCache } from './movie-list-cache';
import { MoviesRepository } from './movies.repository';

@Injectable()
export class MoviesSyncService {
  private readonly logger = new Logger(MoviesSyncService.name);

  constructor(
    private readonly swapi: SwapiClient,
    private readonly movies: MoviesRepository,
    private readonly metrics: ApiMetrics,
    private readonly cache: MovieListCache,
  ) {}

  async sync(): Promise<SyncResultDto> {
    const startedAt = performance.now();
    let received = 0;
    try {
      const catalog = await this.swapi.films();
      received = catalog.length;
      const applied = await this.movies.applyImportedCatalog(catalog);
      if (applied > 0) this.cache.invalidate();
      this.metrics.sync(200, performance.now() - startedAt, received, applied);
      this.logger.log({ event: 'movies.sync', requestId: requestContext.getStore(), outcome: 'ok', received, applied, durationMs: Math.round(performance.now() - startedAt) });
      return { received, applied };
    } catch (error) {
      const status = error instanceof HttpException ? error.getStatus() : 500;
      this.metrics.sync(status, performance.now() - startedAt, received, 0);
      this.logger.warn({
        event: 'movies.sync',
        requestId: requestContext.getStore(),
        outcome: 'failed',
        received,
        applied: 0,
        status,
        durationMs: Math.round(performance.now() - startedAt),
      });
      throw error;
    }
  }
}
