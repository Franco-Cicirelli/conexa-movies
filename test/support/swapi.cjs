function film(uid, title = 'Test film') {
  return {
    uid,
    properties: {
      title,
      episode_id: 4,
      release_date: '1977-05-25',
      director: 'Example director',
      producer: 'Example producer',
      opening_crawl: 'Example opening crawl',
    },
  };
}

module.exports = { film };
