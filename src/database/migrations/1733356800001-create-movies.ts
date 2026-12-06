import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMovies1733356800001 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE movies (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        title varchar(255) NOT NULL,
        release_date date,
        director varchar(255),
        producer varchar(255),
        opening_crawl text,
        episode_number integer,
        swapi_uid varchar(64) CONSTRAINT movies_swapi_uid_unique UNIQUE,
        customized boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz
      )
    `);
    await queryRunner.query('CREATE INDEX movies_active_order ON movies (created_at, id) WHERE deleted_at IS NULL');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE movies');
  }
}
