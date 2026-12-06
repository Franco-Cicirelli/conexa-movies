import { Injectable } from '@nestjs/common';
import { ApiMetrics } from '../observability/api-metrics';
import { MovieListDto } from './dto/movie-list.dto';

const TTL_MS = 30_000;
const MAX_ENTRIES = 200;

@Injectable()
export class MovieListCache {
  private readonly entries = new Map<string, { value: MovieListDto; expiresAt: number }>();
  private generation = 0;

  constructor(private readonly metrics: ApiMetrics) {}

  async getOrLoad(key: string, load: () => Promise<MovieListDto>): Promise<MovieListDto> {
    const entry = this.entries.get(key);
    if (entry && entry.expiresAt > performance.now()) {
      this.metrics.movieCache('hit');
      return entry.value;
    }

    this.entries.delete(key);
    this.metrics.movieCache('miss');
    const generation = this.generation;
    const value = await load();
    if (generation === this.generation) {
      this.entries.set(key, { value, expiresAt: performance.now() + TTL_MS });
      if (this.entries.size > MAX_ENTRIES) {
        const oldest = this.entries.keys().next();
        if (!oldest.done) this.entries.delete(oldest.value);
      }
    }
    return value;
  }

  invalidate(): void {
    this.generation += 1;
    this.entries.clear();
  }
}
