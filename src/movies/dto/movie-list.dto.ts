import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

const queryInteger = ({ value }: { value: unknown }) =>
  typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;

export class MovieListQueryDto {
  @ApiPropertyOptional({ type: 'integer', default: 1, minimum: 1, maximum: Number.MAX_SAFE_INTEGER })
  @Transform(queryInteger)
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  page = 1;

  @ApiPropertyOptional({ type: 'integer', default: 20, minimum: 1, maximum: 100 })
  @Transform(queryInteger)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}

export class MovieSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'A New Hope' })
  title!: string;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: '1977-05-25' })
  releaseDate!: string | null;
}

export class MovieListDto {
  @ApiProperty({ type: [MovieSummaryDto] }) items!: MovieSummaryDto[];
  @ApiProperty({ type: 'integer' }) page!: number;
  @ApiProperty({ type: 'integer' }) limit!: number;
  @ApiProperty({ type: 'integer' }) total!: number;
}
