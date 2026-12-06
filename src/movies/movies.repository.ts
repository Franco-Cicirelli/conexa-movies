import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Movie } from './movie.entity';
import { CreateMovieDto } from './dto/create-movie.dto';

@Injectable()
export class MoviesRepository {
  constructor(@InjectRepository(Movie) private readonly movies: Repository<Movie>) {}

  create(input: CreateMovieDto): Promise<Movie> {
    const { title, releaseDate, director, producer, openingCrawl, episodeNumber } = input;
    return this.movies.save(this.movies.create({
      title,
      releaseDate: releaseDate ?? null,
      director: director ?? null,
      producer: producer ?? null,
      openingCrawl: openingCrawl ?? null,
      episodeNumber: episodeNumber ?? null,
    }));
  }

  findActive(id: string): Promise<Movie | null> {
    return this.movies.findOneBy({ id });
  }

  list(offset: number, limit: number): Promise<[Movie[], number]> {
    return this.movies.findAndCount({
      select: { id: true, title: true, releaseDate: true },
      order: { createdAt: 'ASC', id: 'ASC' },
      skip: offset,
      take: limit,
    });
  }
}
