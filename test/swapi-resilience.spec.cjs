const { afterEach, expect, it, jest: jestApi } = require('@jest/globals');
const { SwapiClient } = require('../dist/swapi/swapi.client');
const { SwapiCircuit } = require('../dist/swapi/swapi-circuit');
const { film } = require('./support/swapi.cjs');

afterEach(() => {
  jestApi.restoreAllMocks();
  jestApi.useRealTimers();
});

it('retries transient failures, but not invalid JSON or retry delays beyond the budget', async () => {
  jestApi.spyOn(Math, 'random').mockReturnValue(0);
  const fetch = jestApi.spyOn(global, 'fetch');
  const client = new SwapiClient({ get: () => 'https://example.com' }, new SwapiCircuit());
  fetch.mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ result: [film('1')] }));
  await expect(client.films()).resolves.toHaveLength(1);
  expect(fetch).toHaveBeenCalledTimes(2);

  fetch.mockResolvedValueOnce(new Response('invalid JSON'));
  await expect(client.films()).rejects.toMatchObject({ status: 502 });
  expect(fetch).toHaveBeenCalledTimes(3);
  fetch.mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '6' } }));
  await expect(client.films()).rejects.toMatchObject({ status: 502 });
  expect(fetch).toHaveBeenCalledTimes(4);
});

it('allows one half-open probe and ignores late results from a previous circuit generation', () => {
  jestApi.useFakeTimers();
  const breaker = new SwapiCircuit();
  const old = breaker.enter();
  for (let n = 0; n < 3; n++) breaker.leave(breaker.enter(), false);
  breaker.leave(old, true);
  expect(() => breaker.enter()).toThrow('circuit is open');
  jestApi.advanceTimersByTime(30_000);
  const probe = breaker.enter();
  expect(probe.probe).toBe(true);
  expect(() => breaker.enter()).toThrow('circuit is open');
  breaker.leave(probe, true);
  expect(breaker.enter().probe).toBe(false);
});
