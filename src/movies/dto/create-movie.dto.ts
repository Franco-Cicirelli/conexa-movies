import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

// PostgreSQL text columns cannot store NUL characters.
// eslint-disable-next-line no-control-regex
const noNullCharacters = /^[^\u0000]*$/u;

export class CreateMovieDto {
  @ApiProperty({ example: 'A New Hope', minLength: 1, maxLength: 255 })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Matches(noNullCharacters)
  title!: string;

  @ApiPropertyOptional({ type: String, nullable: true, format: 'date', example: '1977-05-25' })
  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/^(?!0000)\d{4}-\d{2}-\d{2}$/)
  releaseDate?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Matches(noNullCharacters)
  director?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Matches(noNullCharacters)
  producer?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  @Matches(noNullCharacters)
  openingCrawl?: string | null;

  @ApiPropertyOptional({ type: 'integer', nullable: true, minimum: 1, maximum: 2147483647 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  episodeNumber?: number | null;
}
