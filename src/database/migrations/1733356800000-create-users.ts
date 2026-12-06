import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsers1733356800000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query("CREATE TYPE user_role AS ENUM ('USER', 'ADMIN')");
    await queryRunner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        email varchar(254) NOT NULL CONSTRAINT users_email_unique UNIQUE,
        password_hash text NOT NULL,
        role user_role NOT NULL DEFAULT 'USER',
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE users');
    await queryRunner.query('DROP TYPE user_role');
  }
}
