import { registerAs } from '@nestjs/config';

export const jwtConfig = registerAs('jwt', () => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) throw new Error('JWT_SECRET is required');

  const rawTtl = process.env.JWT_TTL_SECONDS ?? '900';
  const ttlSeconds = Number(rawTtl);
  if (!/^\d+$/.test(rawTtl) || !Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
    throw new Error('JWT_TTL_SECONDS must be a positive integer');
  }

  return { secret, ttlSeconds };
});
