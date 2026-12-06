const { afterEach, expect, it, jest: jestApi } = require('@jest/globals');
const { RateLimiter } = require('../dist/rate-limit/rate-limiter');

afterEach(() => jestApi.useRealTimers());

it('applies independent limits and resets after the window', () => {
  jestApi.useFakeTimers();
  const limiter = new RateLimiter({ get: () => '1' });
  expect(limiter.consume('login', 'a')).toBeUndefined();
  expect(limiter.consume('login', 'b')).toBeUndefined();
  expect(limiter.consume('signup', 'a')).toBeUndefined();
  expect(limiter.consume('login', 'a')).toBe(60);
  jestApi.advanceTimersByTime(60000);
  expect(limiter.consume('login', 'a')).toBeUndefined();
});
