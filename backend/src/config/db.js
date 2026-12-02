import mongoose from 'mongoose';
import { env } from './env.js';

const globalCache = globalThis.__bonsaiDbCache || {
  conn: null,
  promise: null,
  mode: 'memory'
};
globalThis.__bonsaiDbCache = globalCache;

/**
 * Connects once per process (serverless-friendly singleton reuse).
 * Uses MONGO_URI (or MONGODB_URI) and falls back cleanly to memory mode if unreachable.
 */
export async function connectDatabase() {
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    globalCache.mode = 'mongodb';
    return { connected: true, mode: 'mongodb' };
  }

  const uri = env.MONGO_URI;
  if (!uri || uri.includes('<username>')) {
    globalCache.mode = 'memory';
    return { connected: false, mode: 'memory' };
  }

  if (!globalCache.promise) {
    const options = {
      maxPoolSize: 20,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000
    };
    if (env.MONGODB_DB_NAME) {
      options.dbName = env.MONGODB_DB_NAME;
    }

    globalCache.promise = mongoose
      .connect(uri, options)
      .then((m) => {
        globalCache.conn = m;
        globalCache.mode = 'mongodb';
        return { connected: true, mode: 'mongodb' };
      })
      .catch((err) => {
        globalCache.promise = null;
        globalCache.mode = 'memory';
        console.warn('[DB] MongoDB unavailable, using in-memory fallback:', err.message);
        return { connected: false, mode: 'memory' };
      });
  }

  return globalCache.promise;
}

export function getDatabaseMode() {
  if (mongoose.connection.readyState === 1) return 'mongodb';
  return globalCache.mode;
}
