import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Movie } from './movie.entity';
import { MoviesController } from './movies.controller';
import { MoviesRepository } from './movies.repository';
import { MoviesService } from './movies.service';
import { SwapiModule } from '../swapi/swapi.module';
import { MoviesSyncService } from './movies-sync.service';

@Module({
  imports: [TypeOrmModule.forFeature([Movie]), SwapiModule],
  controllers: [MoviesController],
  providers: [MoviesRepository, MoviesService, MoviesSyncService],
})
export class MoviesModule {}
