import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateMovieDto } from '../movies/dto/create-movie.dto';

export type SwapiMovie = Required<CreateMovieDto> & { swapiUid: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function mapSwapiCatalog(payload: unknown): SwapiMovie[] {
  if (!isRecord(payload) || !Array.isArray(payload.result)) {
    throw new Error('SWAPI catalog must contain a result array');
  }

  const seen = new Set<string>();
  return payload.result.map((film: unknown) => {
    if (!isRecord(film) || typeof film.uid !== 'string' || !/^\d{1,64}$/.test(film.uid) ||
      !isRecord(film.properties)) {
      throw new Error('Invalid SWAPI film');
    }

    const { uid, properties } = film;
    if (seen.has(uid)) throw new Error('Duplicate SWAPI film UID');
    seen.add(uid);

    const { title, release_date, director, producer, opening_crawl, episode_id } = properties;
    if (typeof title !== 'string' || typeof release_date !== 'string' || typeof director !== 'string' ||
      typeof producer !== 'string' || typeof opening_crawl !== 'string' || typeof episode_id !== 'number') {
      throw new Error('Invalid SWAPI film properties');
    }

    const input: SwapiMovie = {
      swapiUid: uid,
      title,
      releaseDate: release_date,
      director,
      producer,
      openingCrawl: opening_crawl,
      episodeNumber: episode_id,
    };
    const movie = plainToInstance(CreateMovieDto, input);
    if (validateSync(movie).length) throw new Error('Invalid SWAPI film values');
    return { ...input, title: movie.title };
  });
}
