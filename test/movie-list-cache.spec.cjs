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
