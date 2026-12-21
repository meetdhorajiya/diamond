import "server-only";

import dns from "node:dns";
import mongoose from "mongoose";

/**
 * Cached Mongoose connection.
 *
 * On Vercel/serverless, module state is reused across warm invocations. Without
 * caching, every request would open a new connection and quickly exhaust Atlas
 * M0's connection cap. We memoise the connection promise on `globalThis`.
 */
const uri = (process.env.MONGODB_URI ?? "")
  .trim()
  .replace(/^MONGODB_URI\s*=\s*/i, "")
  .replace(/^["']|["']$/g, "");

if (process.platform === "win32" && uri.startsWith("mongodb+srv://")) {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis._mongooseCache ?? { conn: null, promise: null };
globalThis._mongooseCache = cached;

export const mongoEnabled = uri.trim().length > 0;

/** Connect (once) and return the Mongoose instance. Throws if URI is unset. */
export async function dbConnect(): Promise<typeof mongoose> {
  if (!mongoEnabled) {
    throw new Error("MONGODB_URI is not set - database is unavailable.");
  }
  if (cached.conn) return cached.conn;
  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10_000,
      maxPoolSize: 10,
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}
