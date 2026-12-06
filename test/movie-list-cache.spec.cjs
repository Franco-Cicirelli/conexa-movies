const { afterEach, expect, it, jest: jestApi } = require('@jest/globals');
const { MovieListCache } = require('../dist/movies/movie-list-cache');

afterEach(() => jestApi.useRealTimers());

it('expires entries and evicts the oldest when capacity is reached', async () => {
  jestApi.useFakeTimers();
  const movieCache = jestApi.fn();
  const cache = new MovieListCache({ movieCache });
  const load = jestApi.fn(async () => ({ items: [], page: 1, limit: 20, total: 0 }));
  await cache.getOrLoad('1:20', load);
  await cache.getOrLoad('1:20', load);
  expect(load).toHaveBeenCalledTimes(1);
  expect(movieCache.mock.calls).toEqual([['miss'], ['hit']]);
  jestApi.advanceTimersByTime(30_001);
  await cache.getOrLoad('1:20', load);
  expect(load).toHaveBeenCalledTimes(2);

  for (let page = 2; page <= 201; page++) await cache.getOrLoad(`${page}:20`, load);
  await cache.getOrLoad('1:20', load);
  expect(load).toHaveBeenCalledTimes(203);
});

it('does not cache failures or restore an entry across invalidation', async () => {
  const cache = new MovieListCache({ movieCache() {} });
  await expect(cache.getOrLoad('page', () => Promise.reject(new Error('failed')))).rejects.toThrow('failed');
  const old = Promise.withResolvers();
  const read = cache.getOrLoad('page', () => old.promise);
  cache.invalidate();
  old.resolve({ total: 0 });
  await expect(read).resolves.toEqual({ total: 0 });
  await expect(cache.getOrLoad('page', async () => ({ total: 1 }))).resolves.toEqual({ total: 1 });
});

it('coalesces a burst per key and lets other pages resolve independently', async () => {
  const cache = new MovieListCache({ movieCache() {} });
  const first = Promise.withResolvers();
  const load = jestApi.fn(() => first.promise);
  const burst = Array.from({ length: 20 }, () => cache.getOrLoad('1:20', load));
  await expect(cache.getOrLoad('2:20', async () => ({ page: 2 }))).resolves.toEqual({ page: 2 });
  expect(load).toHaveBeenCalledTimes(1);
  first.resolve({ page: 1 });
  await expect(Promise.all(burst)).resolves.toEqual(Array(20).fill({ page: 1 }));
});

it('shares errors, then starts fresh and preserves newer pending work during invalidation', async () => {
  const cache = new MovieListCache({ movieCache() {} });
  const failedLoad = jestApi.fn(() => { throw new Error('failed'); });
  const responses = await Promise.allSettled([
    cache.getOrLoad('page', failedLoad), cache.getOrLoad('page', failedLoad),
  ]);
  expect(failedLoad).toHaveBeenCalledTimes(1);
  expect(responses.map(({ reason }) => reason.message)).toEqual(['failed', 'failed']);

  const old = Promise.withResolvers();
  const newer = Promise.withResolvers();
  const oldRequest = cache.getOrLoad('page', () => old.promise);
  cache.invalidate();
  const newRequest = cache.getOrLoad('page', () => newer.promise);
  old.resolve({ total: 0 });
  await expect(oldRequest).resolves.toEqual({ total: 0 });
  const unexpectedLoad = jestApi.fn();
  const joined = cache.getOrLoad('page', unexpectedLoad);
  newer.resolve({ total: 1 });
  await expect(Promise.all([newRequest, joined])).resolves.toEqual([{ total: 1 }, { total: 1 }]);
  expect(unexpectedLoad).not.toHaveBeenCalled();
});
