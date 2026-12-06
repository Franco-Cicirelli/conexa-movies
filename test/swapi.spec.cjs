const { expect, it, jest: jestApi } = require('@jest/globals');
const { BadGatewayException } = require('@nestjs/common');
const { mapSwapiCatalog } = require('../dist/swapi/swapi-mapper');
const { MoviesSyncService } = require('../dist/movies/movies-sync.service');
const { film } = require('./support/swapi.cjs');

it('maps a provider catalog and rejects invalid entries or duplicate UIDs', () => {
  const valid = film('1', '  Test film  ');
  expect(mapSwapiCatalog({ result: [valid] })).toEqual([{
    swapiUid: '1', title: 'Test film', episodeNumber: 4, releaseDate: '1977-05-25',
    director: 'Example director', producer: 'Example producer', openingCrawl: 'Example opening crawl',
  }]);
  for (const payload of [{}, { result: [null] }, { result: [valid, valid] }, {
    result: [{ ...valid, properties: { ...valid.properties, release_date: '2025-02-30' } }],
  }]) {
    expect(() => mapSwapiCatalog(payload)).toThrow();
  }
});

it('does not call persistence if the provider rejects', async () => {
  const error = new BadGatewayException();
  const movies = { applyImportedCatalog: jestApi.fn() };
  const service = new MoviesSyncService({ films: async () => { throw error; } }, movies, { sync: jestApi.fn() });
  service.logger.warn = jestApi.fn();
  await expect(service.sync()).rejects.toBe(error);
  expect(movies.applyImportedCatalog).not.toHaveBeenCalled();
});
