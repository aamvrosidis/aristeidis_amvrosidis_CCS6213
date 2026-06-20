const Article = require('../models/Article');
const cache = require('../services/cache.service');

async function listTags(req, res) {
  const cacheKey = 'tags:all';

  const cached = await cache.get(cacheKey);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json(cached);
  }

  const tags = await Article.distinct('tagList');
  const payload = { tags: tags.sort() };

  // Tags change infrequently relative to articles, so a longer TTL is safe.
  await cache.set(cacheKey, payload, 300);
  res.set('X-Cache', 'MISS');
  res.json(payload);
}

module.exports = { listTags };
