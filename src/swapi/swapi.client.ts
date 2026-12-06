import { BadGatewayException, GatewayTimeoutException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mapSwapiCatalog, SwapiMovie } from './swapi-mapper';

@Injectable()
export class SwapiClient {
  constructor(private readonly config: ConfigService) {}

  async films(): Promise<SwapiMovie[]> {
    const baseUrl = this.config.get('SWAPI_BASE_URL', 'https://www.swapi.tech/api');
    const signal = AbortSignal.timeout(5000);

    try {
      const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/films`, { signal });
      if (!response.ok) {
        await response.body?.cancel();
        throw new Error(`SWAPI returned HTTP ${response.status}`);
      }
      const payload: unknown = await response.json();
      return mapSwapiCatalog(payload);
    } catch (cause) {
      if (signal.aborted) throw new GatewayTimeoutException('SWAPI request timed out', { cause });
      throw new BadGatewayException('SWAPI request failed or returned an invalid catalog', { cause });
    }
  }
}
