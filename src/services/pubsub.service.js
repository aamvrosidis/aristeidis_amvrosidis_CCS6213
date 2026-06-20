const { redisClient, getSubscriberClient } = require('../config/redis');

const CHANNELS = {
  ARTICLE_CREATED: 'article:created',
  USER_FOLLOWED: 'user:followed',
};

async function publish(channel, payload) {
  try {
    await redisClient.publish(channel, JSON.stringify(payload));
  } catch (err) {
    console.error(`[pubsub] failed to publish to ${channel}:`, err.message);
  }
}

/**
 * Opens a dedicated duplicate connection for this subscription. node-redis
 * v4 puts a client into "subscriber mode" as soon as SUBSCRIBE is issued,
 * after which it can no longer run ordinary commands - so subscribers must
 * never share a connection with the GET/SET/PUBLISH client.
 */
async function subscribe(channel, handler) {
  const subscriber = getSubscriberClient();
  subscriber.on('error', (err) => console.error(`[pubsub] subscriber error (${channel}):`, err.message));
  await subscriber.connect();
  await subscriber.subscribe(channel, (message) => {
    try {
      handler(JSON.parse(message));
    } catch (err) {
      console.error(`[pubsub] handler error on ${channel}:`, err.message);
    }
  });
  return subscriber;
}

module.exports = { publish, subscribe, CHANNELS };
