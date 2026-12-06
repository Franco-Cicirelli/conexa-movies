import { Injectable } from '@nestjs/common';

interface Measurement {
  count: number;
  totalMs: number;
  maxMs: number;
}

function record(series: Map<string, Measurement>, label: string, elapsedMs: number): void {
  const sample = series.get(label) ?? { count: 0, totalMs: 0, maxMs: 0 };
  sample.count += 1;
  sample.totalMs += elapsedMs;
  sample.maxMs = Math.max(sample.maxMs, elapsedMs);
  series.set(label, sample);
}

@Injectable()
export class ApiMetrics {
  private readonly http = new Map<string, Measurement>();
  private readonly syncs = new Map<string, Measurement>();
  private received = 0;
  private applied = 0;

  request(method: string, route: string, status: number, elapsedMs: number): void {
    record(this.http, `${method} ${route} ${status}`, elapsedMs);
  }

  sync(status: number, elapsedMs: number, received: number, applied: number): void {
    record(this.syncs, String(status), elapsedMs);
    this.received += received;
    this.applied += applied;
  }

  snapshot() {
    return {
      http: Object.fromEntries(this.http),
      sync: { requests: Object.fromEntries(this.syncs), received: this.received, applied: this.applied },
    };
  }
}
