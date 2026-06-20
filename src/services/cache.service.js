const { redisClient } = require('../config/redis');

const DEFAULT_TTL = 60; // seconds

/**
 * Cache-aside read. Returns the parsed value, or null on a miss or any
 * Redis error - caching is an optimisation, never a hard dependency, so
 * failures here must fall through to the database rather than break the
 * request.
 */
async function get(key) {
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    console.error('[cache] get error:', err.message);
    return null;
  }
}

async function set(key, value, ttlSeconds = DEFAULT_TTL) {
  try {
    await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch (err) {
    console.error('[cache] set error:', err.message);
  }
}

/**
 * Deletes every key matching a glob pattern (e.g. "articles:list:*").
 * Uses SCAN rather than KEYS so the invalidation never blocks the Redis
 * event loop on a large keyspace, even though our cached key count is
 * small in this project.
 */
async function invalidatePattern(pattern) {
  try {
    let cursor = 0;
    do {
      const reply = await redisClient.scan(cursor, { MATCH: pattern, COUNT: 100 });
      cursor = reply.cursor;
      if (reply.keys.length) {
        await redisClient.del(reply.keys);
      }
    } while (cursor !== 0);
  } catch (err) {
    console.error('[cache] invalidate error:', err.message);
  }
}

module.exports = { get, set, invalidatePattern, DEFAULT_TTL };
