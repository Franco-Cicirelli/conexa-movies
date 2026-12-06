import type { DataSourceOptions } from 'typeorm';
import { User } from '../users/user.entity';
import { CreateUsers1733356800000 } from './migrations/1733356800000-create-users';
import { CreateMovies1733356800001 } from './migrations/1733356800001-create-movies';
import { Movie } from '../movies/movie.entity';

export function databaseOptions(): DataSourceOptions {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');

  return {
    type: 'postgres',
    url,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    entities: [User, Movie],
    migrations: [CreateUsers1733356800000, CreateMovies1733356800001],
    synchronize: false,
    uuidExtension: 'pgcrypto',
    installExtensions: false,
  };
}
