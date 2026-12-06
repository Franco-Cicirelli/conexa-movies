import { Injectable, ServiceUnavailableException } from '@nestjs/common';

const FAILURE_LIMIT = 3;
const OPEN_MS = 30_000;

type Lease = { generation: number; probe: boolean };

@Injectable()
export class SwapiCircuit {
  private generation = 0;
  private failures = 0;
  private reopenAt = 0;
  private probing = false;

  enter(): Lease {
    if (!this.reopenAt) return { generation: this.generation, probe: false };
    if (performance.now() < this.reopenAt || this.probing) {
      throw new ServiceUnavailableException('SWAPI circuit is open');
    }
    this.probing = true;
    return { generation: this.generation, probe: true };
  }

  leave(lease: Lease, success: boolean): void {
    if (lease.generation !== this.generation) return;
    if (success) {
      this.failures = 0;
      if (lease.probe) {
        this.reopenAt = 0;
        this.probing = false;
        this.generation += 1;
      }
      return;
    }

    this.failures += 1;
    if (lease.probe || this.failures >= FAILURE_LIMIT) {
      this.reopenAt = performance.now() + OPEN_MS;
      this.probing = false;
      this.generation += 1;
    }
  }
}
