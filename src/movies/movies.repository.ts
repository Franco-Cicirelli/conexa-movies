import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Movie } from './movie.entity';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';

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

  async deleteActive(id: string): Promise<boolean> {
    const result = await this.movies.createQueryBuilder().softDelete()
      .where('id = :id AND deleted_at IS NULL', { id })
      .execute();
    return Boolean(result.affected);
  }

  updateActive(id: string, input: UpdateMovieDto): Promise<Movie | null> {
    return this.movies.manager.transaction(async (manager) => {
      const result = await manager.createQueryBuilder().update(Movie)
        .set({ ...input, customized: () => 'customized OR swapi_uid IS NOT NULL' })
        .where('id = :id AND deleted_at IS NULL', { id })
        .execute();
      return result.affected ? manager.findOneBy(Movie, { id }) : null;
    });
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
