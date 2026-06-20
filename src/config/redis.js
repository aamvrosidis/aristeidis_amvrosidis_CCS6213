const { createClient } = require('redis');

/**
 * A single shared client handles ordinary commands (GET/SET/SCAN/DEL) and
 * also doubles as the Pub/Sub *publisher*, since issuing PUBLISH does not
 * put a node-redis v4 client into subscriber mode.
 *
 * Subscriber connections are different: once a client issues SUBSCRIBE it
 * can no longer run normal commands, so each subscriber gets its own
 * duplicated connection (see getSubscriberClient below).
 */
const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err) => console.error('[redis] client error:', err.message));

async function connectRedis() {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log('[redis] connected');
  }
  return redisClient;
}

function getSubscriberClient() {
  return redisClient.duplicate();
}

module.exports = { redisClient, connectRedis, getSubscriberClient };
