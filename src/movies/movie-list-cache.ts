import { Injectable } from '@nestjs/common';
import { ApiMetrics } from '../observability/api-metrics';
import { MovieListDto } from './dto/movie-list.dto';

const TTL_MS = 30_000;
const MAX_ENTRIES = 200;

@Injectable()
export class MovieListCache {
  private readonly entries = new Map<string, { value: MovieListDto; expiresAt: number }>();
  private readonly inFlight = new Map<string, Promise<MovieListDto>>();
  private generation = 0;

  constructor(private readonly metrics: ApiMetrics) {}

  async getOrLoad(key: string, load: () => Promise<MovieListDto>): Promise<MovieListDto> {
    const entry = this.entries.get(key);
    if (entry && entry.expiresAt > performance.now()) {
      this.metrics.movieCache('hit');
      return entry.value;
    }

    this.entries.delete(key);
    const pending = this.inFlight.get(key);
    if (pending) {
      this.metrics.movieCache('joined');
      return pending;
    }

    this.metrics.movieCache('miss');
    const generation = this.generation;
    const work = Promise.resolve().then(load).then((value) => {
      if (generation === this.generation) this.store(key, value);
      return value;
    }).finally(() => {
      // A newer generation may already have its own work for this page.
      if (this.inFlight.get(key) === work) this.inFlight.delete(key);
    });
    this.inFlight.set(key, work);
    return work;
  }

  private store(key: string, value: MovieListDto): void {
    this.entries.set(key, { value, expiresAt: performance.now() + TTL_MS });
    if (this.entries.size > MAX_ENTRIES) {
      const oldest = this.entries.keys().next();
      if (!oldest.done) this.entries.delete(oldest.value);
    }
  }

  invalidate(): void {
    this.generation += 1;
    this.entries.clear();
    this.inFlight.clear();
  }
}
