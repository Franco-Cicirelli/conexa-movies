import { ApiProperty } from '@nestjs/swagger';
import { MovieSummaryDto } from './movie-list.dto';

export class MovieDetailDto extends MovieSummaryDto {
  @ApiProperty({ type: String, nullable: true }) director!: string | null;
  @ApiProperty({ type: String, nullable: true }) producer!: string | null;
  @ApiProperty({ type: String, nullable: true }) openingCrawl!: string | null;
  @ApiProperty({ type: 'integer', nullable: true }) episodeNumber!: number | null;
}
