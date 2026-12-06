import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBadGatewayResponse, ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse,
  ApiGatewayTimeoutResponse, ApiNotFoundResponse,
  ApiServiceUnavailableResponse, ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiParam, ApiTags, ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Public, RequireRole } from '../auth/guards/access';
import { UserRole } from '../users/user.entity';
import { MovieDetailDto } from './dto/movie-detail.dto';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';
import { MovieListDto, MovieListQueryDto } from './dto/movie-list.dto';
import { MoviesService } from './movies.service';
import { MoviesSyncService } from './movies-sync.service';
import { SyncResultDto } from './dto/sync-result.dto';

import { RateLimit } from '../rate-limit/rate-limit.guard';

@ApiTags('movies')
@Controller('movies')
export class MoviesController {
  constructor(
    private readonly movies: MoviesService,
    private readonly synchronization: MoviesSyncService,
  ) {}

  @Post('sync')
  @RateLimit('sync')
  @HttpCode(HttpStatus.OK)
  @RequireRole(UserRole.Admin)
  @ApiBearerAuth()
  @ApiOkResponse({ type: SyncResultDto })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
  @ApiForbiddenResponse({ description: 'ADMIN role required' })
  @ApiBadGatewayResponse({ description: 'SWAPI failed or returned an invalid catalog' })
  @ApiGatewayTimeoutResponse({ description: 'SWAPI timed out' })
  @ApiServiceUnavailableResponse({ description: 'SWAPI circuit is open' })
  sync(): Promise<SyncResultDto> {
    return this.synchronization.sync();
  }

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

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequireRole(UserRole.Admin)
  @ApiBearerAuth()
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiNoContentResponse()
  @ApiBadRequestResponse({ description: 'Invalid movie UUID' })
  @ApiUnauthorizedResponse({ description: 'Missing or invalid token' })
  @ApiForbiddenResponse({ description: 'ADMIN role required' })
  @ApiNotFoundResponse({ description: 'Movie not found' })
  delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.movies.delete(id);
  }
}
