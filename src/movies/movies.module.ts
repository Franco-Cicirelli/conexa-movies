import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Movie } from './movie.entity';
import { MoviesController } from './movies.controller';
import { MoviesRepository } from './movies.repository';
import { MoviesService } from './movies.service';
import { SwapiModule } from '../swapi/swapi.module';
import { ObservabilityModule } from '../observability/observability.module';
import { MovieListCache } from './movie-list-cache';
import { MoviesSyncService } from './movies-sync.service';

@Module({
  imports: [TypeOrmModule.forFeature([Movie]), SwapiModule, ObservabilityModule],
  controllers: [MoviesController],
  providers: [MoviesRepository, MoviesService, MoviesSyncService, MovieListCache],
})
export class MoviesModule {}
