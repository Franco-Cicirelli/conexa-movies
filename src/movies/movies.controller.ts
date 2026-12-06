import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiNotFoundResponse,
  ApiCreatedResponse, ApiOkResponse, ApiParam, ApiTags, ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Public, RequireRole } from '../auth/guards/access';
import { UserRole } from '../users/user.entity';
import { MovieDetailDto } from './dto/movie-detail.dto';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';
import { MovieListDto, MovieListQueryDto } from './dto/movie-list.dto';
import { MoviesService } from './movies.service';

@ApiTags('movies')
@Controller('movies')
export class MoviesController {
  constructor(private readonly movies: MoviesService) {}

  @Post()
  @RequireRole(UserRole.Admin)
  @ApiBearerAuth()
  @ApiCreatedResponse({ type: MovieDetailDto })
  @ApiBadRequestResponse({ description: 'Invalid movie or unexpected properties' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
  @ApiForbiddenResponse({ description: 'ADMIN role required' })
  create(@Body() input: CreateMovieDto): Promise<MovieDetailDto> {
    return this.movies.create(input);
  }

  @Get()
  @Public()
  @ApiOkResponse({ type: MovieListDto })
  @ApiBadRequestResponse({ description: 'Invalid pagination' })
  list(@Query() query: MovieListQueryDto): Promise<MovieListDto> {
    return this.movies.list(query);
  }

  @Get(':id')
  @RequireRole(UserRole.User)
  @ApiBearerAuth()
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: MovieDetailDto })
  @ApiBadRequestResponse({ description: 'Invalid movie UUID' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
  @ApiForbiddenResponse({ description: 'USER role required' })
  @ApiNotFoundResponse({ description: 'Movie not found' })
  detail(@Param('id', ParseUUIDPipe) id: string): Promise<MovieDetailDto> {
    return this.movies.detail(id);
  }

  @Patch(':id')
  @RequireRole(UserRole.Admin)
  @ApiBearerAuth()
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: MovieDetailDto })
  @ApiBadRequestResponse({ description: 'Invalid movie fields or UUID' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
  @ApiForbiddenResponse({ description: 'ADMIN role required' })
  @ApiNotFoundResponse({ description: 'Movie not found' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() input: UpdateMovieDto): Promise<MovieDetailDto> {
    return this.movies.update(id, input);
  }
}
