import type { DataSourceOptions } from 'typeorm';
import { User } from '../users/user.entity';
import { CreateUsers1733356800000 } from './migrations/1733356800000-create-users';

export function databaseOptions(): DataSourceOptions {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');

  return {
    type: 'postgres',
    url,
    entities: [User],
    migrations: [CreateUsers1733356800000],
    synchronize: false,
    uuidExtension: 'pgcrypto',
    installExtensions: false,
  };
}
