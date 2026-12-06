import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Movie } from './movie.entity';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';
import type { SwapiMovie } from '../swapi/swapi-mapper';

@Injectable()
export class MoviesRepository {
  constructor(@InjectRepository(Movie) private readonly movies: Repository<Movie>) {}

  async applyImportedCatalog(catalog: SwapiMovie[]): Promise<number> {
    if (catalog.length === 0) return 0;

    return this.movies.manager.transaction(async (manager) => {
      const [result] = await manager.query<{ applied: number }[]>(`
        WITH applied AS (
          INSERT INTO movies (
            swapi_uid, title, release_date, director, producer, opening_crawl, episode_number
          )
          SELECT "swapiUid", title, "releaseDate", director, producer, "openingCrawl", "episodeNumber"
          FROM jsonb_to_recordset($1::jsonb) AS entry(
            "swapiUid" text, title text, "releaseDate" date, director text,
            producer text, "openingCrawl" text, "episodeNumber" integer
          )
          ORDER BY "swapiUid"
          ON CONFLICT (swapi_uid) DO UPDATE SET
            title = EXCLUDED.title,
            release_date = EXCLUDED.release_date,
            director = EXCLUDED.director,
            producer = EXCLUDED.producer,
            opening_crawl = EXCLUDED.opening_crawl,
            episode_number = EXCLUDED.episode_number,
            updated_at = now()
          WHERE NOT movies.customized AND movies.deleted_at IS NULL
            AND (movies.title, movies.release_date, movies.director, movies.producer,
                 movies.opening_crawl, movies.episode_number)
              IS DISTINCT FROM
                (EXCLUDED.title, EXCLUDED.release_date, EXCLUDED.director, EXCLUDED.producer,
                 EXCLUDED.opening_crawl, EXCLUDED.episode_number)
          RETURNING 1
        )
        SELECT count(*)::integer AS applied FROM applied
      `, [JSON.stringify(catalog)]);
      return result.applied;
    });
  }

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
