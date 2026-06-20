require('dotenv').config();

const app = require('./src/app');
const connectDB = require('./src/config/db');
const { connectRedis } = require('./src/config/redis');
const { initNotificationSubscribers } = require('./src/subscribers/notification.subscriber');

const PORT = process.env.PORT || 3000;

async function start() {
  if (!process.env.JWT_SECRET) {
    console.warn('[startup] JWT_SECRET is not set - using an insecure development default.');
    process.env.JWT_SECRET = 'dev-only-secret-do-not-use-in-production';
  }

  try {
    await connectDB();
    await connectRedis();
    await initNotificationSubscribers();

    app.listen(PORT, () => {
      console.log(`Conduit API listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('[startup] failed to start server:', err);
    process.exit(1);
  }
}

start();
