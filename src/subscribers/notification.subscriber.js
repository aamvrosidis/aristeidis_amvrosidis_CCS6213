const { subscribe, CHANNELS } = require('../services/pubsub.service');

/**
 * Demonstrates a decoupled, event-driven consumer of domain events.
 * In a larger system these handlers would fan out to real services
 * (email/push notifications, a search indexer, an activity feed writer)
 * without the original request having to wait on any of that work.
 */
async function initNotificationSubscribers() {
  await subscribe(CHANNELS.ARTICLE_CREATED, (payload) => {
    console.log(
      `[notification] "${payload.title}" was published by ${payload.authorUsername} (slug: ${payload.slug})`
    );
  });

  await subscribe(CHANNELS.USER_FOLLOWED, (payload) => {
    console.log(
      `[notification] ${payload.followerUsername} started following ${payload.followeeUsername}`
    );
  });

  console.log('[pubsub] notification subscribers initialised');
}

module.exports = { initNotificationSubscribers };
