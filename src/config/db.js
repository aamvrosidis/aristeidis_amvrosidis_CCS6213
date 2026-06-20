const mongoose = require('mongoose');

/**
 * Establishes the MongoDB connection used by all Mongoose models.
 * Connection lifecycle events are logged so connectivity issues are
 * visible immediately during startup or after a network blip.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/conduit';

  mongoose.connection.on('connected', () => console.log('[mongo] connected'));
  mongoose.connection.on('error', (err) => console.error('[mongo] connection error:', err.message));
  mongoose.connection.on('disconnected', () => console.warn('[mongo] disconnected'));

  await mongoose.connect(uri);
}

module.exports = connectDB;
