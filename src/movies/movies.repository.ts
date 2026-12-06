import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Movie } from './movie.entity';

@Injectable()
export class MoviesRepository {
  constructor(@InjectRepository(Movie) private readonly movies: Repository<Movie>) {}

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
