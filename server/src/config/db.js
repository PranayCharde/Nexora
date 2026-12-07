import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connects to MongoDB using Mongoose.
 * Returns true if connected, false if connection fails (so the server can still
 * report database status cleanly in development before Atlas/local DB is configured).
 */
export async function connectDB() {
  if (!env.mongoUri) {
    console.warn('[DB] MONGO_URI is not set in server/.env. Skipping MongoDB connection.');
    return false;
  }

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[DB] MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`[DB] MongoDB connection failed: ${error.message}`);
    return false;
  }
}

export function getDbState() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

