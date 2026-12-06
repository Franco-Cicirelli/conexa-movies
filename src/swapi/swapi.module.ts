import { Module } from '@nestjs/common';
import { SwapiCircuit } from './swapi-circuit';
import { SwapiClient } from './swapi.client';

@Module({
  providers: [SwapiClient, SwapiCircuit],
  exports: [SwapiClient],
})
export class SwapiModule {}
