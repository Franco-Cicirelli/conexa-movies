import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/guards/access';
import { MovieListDto, MovieListQueryDto } from './dto/movie-list.dto';
import { MoviesService } from './movies.service';

@ApiTags('movies')
@Controller('movies')
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}

  @Get()
  @Public()
  @ApiOkResponse({ type: MovieListDto })
  @ApiBadRequestResponse({ description: 'Invalid pagination' })
  list(@Query() query: MovieListQueryDto): Promise<MovieListDto> {
    return this.movies.list(query);
  }
}
