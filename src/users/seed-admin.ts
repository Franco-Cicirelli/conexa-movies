import 'reflect-metadata';
import { argon2id, hash } from 'argon2';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CredentialsDto } from '../auth/dto/credentials.dto';
import dataSource from '../database/data-source';
import { User, UserRole } from './user.entity';

async function seedAdmin(): Promise<void> {
  const credentials = plainToInstance(CredentialsDto, {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  });
  if ((await validate(credentials)).length) throw new Error('Invalid ADMIN_EMAIL or ADMIN_PASSWORD');

  await dataSource.initialize();
  try {
    const users = dataSource.getRepository(User);
    const { email, password } = credentials;
    const existing = await users.findOneBy({ email });
    if (existing?.role === UserRole.Admin) return;
    if (!existing) {
      await users.createQueryBuilder().insert()
        .values({ email, passwordHash: await hash(password, { type: argon2id }), role: UserRole.Admin })
        .onConflict('("email") DO NOTHING').execute();
      if ((await users.findOneBy({ email }))?.role === UserRole.Admin) return;
    }
    throw new Error('Admin email already belongs to a regular user');
  } finally {
    await dataSource.destroy();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
