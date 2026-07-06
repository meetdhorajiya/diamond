/**
 * Minimal in-memory fixed-window rate limiter.
 *
 * State lives in a module-level Map, so limits are counted PER SERVER INSTANCE
 * (per Edge isolate / Node process). That is sufficient for this app's current
 * single-instance / temporary setup. If you scale to multiple instances and need
 * a shared counter, swap the `buckets` store for Redis/Upstash — the `rateLimit`
 * signature can stay the same.
 *
 * Edge-safe: uses only a Map and Date.now() (no Node-only APIs), so it works from
 * middleware as well as Node route handlers.
 */

interface Bucket {
  count: number;
  /** Epoch ms at which the current window rolls over. */
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Drop expired buckets once the Map grows past a threshold (bounds memory). */
function sweep(now: number): void {
  if (buckets.size < 5000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export interface RateLimitResult {
  /** True when this hit is within the allowed `limit` for the window. */
  ok: boolean;
  limit: number;
  /** Hits remaining in the current window (0 when over the limit). */
  remaining: number;
  /** Epoch ms when the window resets. */
  resetAt: number;
  /** Seconds until the window resets (for the `Retry-After` header). */
  retryAfter: number;
}

/**
 * Count one hit for `key` and report whether it stays within `limit` per
 * `windowMs`. The first hit that exceeds `limit` (and every hit after, until the
 * window rolls over) returns `ok: false`.
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now);

  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;

  const remaining = Math.max(0, limit - bucket.count);
  const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  return { ok: bucket.count <= limit, limit, remaining, resetAt: bucket.resetAt, retryAfter };
}
