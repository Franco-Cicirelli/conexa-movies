import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type RateLimitPolicy = 'signup' | 'login' | 'sync';
type Bucket = { count: number; expiresAt: number };

const WINDOW_MS = 60_000;
const MAX_BUCKETS = 4096;

function positiveInteger(value: string, name: string): number {
  const result = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(result) || result < 1) {
    throw new Error(`${name} must be a positive integer`);
  }
  return result;
}

@Injectable()
export class RateLimiter {
  private readonly limits: Record<RateLimitPolicy, number>;
  private readonly buckets: Record<RateLimitPolicy, Map<string, Bucket>> = {
    signup: new Map(), login: new Map(), sync: new Map(),
  };
  private nextSweepAt = 0;

  constructor(config: ConfigService) {
    const auth = positiveInteger(config.get('AUTH_RATE_LIMIT_PER_MINUTE', '30'), 'AUTH_RATE_LIMIT_PER_MINUTE');
    const sync = positiveInteger(config.get('SYNC_RATE_LIMIT_PER_MINUTE', '12'), 'SYNC_RATE_LIMIT_PER_MINUTE');
    this.limits = { signup: auth, login: auth, sync };
  }

  consume(policy: RateLimitPolicy, key: string): number | undefined {
    const now = performance.now();
    if (now >= this.nextSweepAt) {
      for (const buckets of Object.values(this.buckets)) {
        for (const [identity, bucket] of buckets) {
          if (bucket.expiresAt <= now) buckets.delete(identity);
        }
      }
      this.nextSweepAt = now + WINDOW_MS;
    }

    const buckets = this.buckets[policy];
    let bucket = buckets.get(key);
    if (!bucket || bucket.expiresAt <= now) {
      if (!bucket && buckets.size >= MAX_BUCKETS) return Math.max(1, Math.ceil((this.nextSweepAt - now) / 1000));
      bucket = { count: 0, expiresAt: now + WINDOW_MS };
      buckets.set(key, bucket);
    }

    if (bucket.count >= this.limits[policy]) return Math.max(1, Math.ceil((bucket.expiresAt - now) / 1000));
    bucket.count += 1;
  }
}
