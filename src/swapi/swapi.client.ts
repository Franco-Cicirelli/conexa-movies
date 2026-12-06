import { BadGatewayException, GatewayTimeoutException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mapSwapiCatalog, SwapiMovie } from './swapi-mapper';
import { SwapiCircuit } from './swapi-circuit';

const BUDGET_MS = 5000;
const ATTEMPT_MS = 1800;
const MAX_ATTEMPTS = 3;
const TRANSIENT = new Set([408, 429, 500, 502, 503, 504]);

class SwapiFailure extends Error {
  constructor(
    readonly status: 502 | 504,
    readonly retryable: boolean,
    readonly retryAfter = 0,
    cause?: unknown,
  ) {
    super('SWAPI request failed', { cause });
  }
}

function retryAfterMs(value: string | null): number {
  if (!value) return 0;
  if (/^\d+$/.test(value)) return Number(value) * 1000;
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : 0;
}

@Injectable()
export class SwapiClient {
  constructor(private readonly config: ConfigService, private readonly circuit: SwapiCircuit) {}

  async films(): Promise<SwapiMovie[]> {
    const lease = this.circuit.enter();
    const deadline = performance.now() + BUDGET_MS;
    let success = false;

    try {
      const baseUrl = this.config.get('SWAPI_BASE_URL', 'https://www.swapi.tech/api');
      const url = new URL(`${baseUrl.replace(/\/+$/, '')}/films`);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Invalid SWAPI protocol');
      const catalog = await this.fetchWithRetries(url.href, deadline, lease.probe ? 1 : MAX_ATTEMPTS);
      success = true;
      return catalog;
    } catch (cause) {
      if (cause instanceof SwapiFailure && cause.status === 504) {
        throw new GatewayTimeoutException('SWAPI request timed out', { cause });
      }
      throw new BadGatewayException('SWAPI request failed or returned an invalid catalog', { cause });
    } finally {
      this.circuit.leave(lease, success);
    }
  }

  private async fetchWithRetries(url: string, deadline: number, maxAttempts: number): Promise<SwapiMovie[]> {
    for (let attempt = 1; ; attempt++) {
      const remaining = Math.floor(deadline - performance.now());
      if (remaining <= 0) throw new SwapiFailure(504, false);
      try {
        return await this.attempt(url, AbortSignal.timeout(Math.min(remaining, ATTEMPT_MS)));
      } catch (error) {
        if (!(error instanceof SwapiFailure) || !error.retryable || attempt >= maxAttempts) throw error;
        const jittered = Math.floor(Math.random() * 200 * 2 ** (attempt - 1));
        const delay = Math.max(error.retryAfter, jittered);
        if (delay >= deadline - performance.now()) throw error;
        await new Promise<void>((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  private async attempt(url: string, signal: AbortSignal): Promise<SwapiMovie[]> {
    let response: Response;
    try {
      response = await fetch(url, { signal });
    } catch (error) {
      throw new SwapiFailure(signal.aborted ? 504 : 502, true, 0, error);
    }

    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      const timedOut = response.status === 408 || response.status === 504;
      throw new SwapiFailure(timedOut ? 504 : 502, TRANSIENT.has(response.status), retryAfterMs(response.headers.get('retry-after')));
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      throw new SwapiFailure(signal.aborted ? 504 : 502, signal.aborted || error instanceof TypeError, 0, error);
    }
    try {
      return mapSwapiCatalog(payload);
    } catch (error) {
      throw new SwapiFailure(502, false, 0, error);
    }
  }
}
