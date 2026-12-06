import { ApiProperty } from '@nestjs/swagger';

export class SyncResultDto {
  @ApiProperty({ type: 'integer', minimum: 0, example: 6 })
  received!: number;

  @ApiProperty({ type: 'integer', minimum: 0, example: 0 })
  applied!: number;
}
