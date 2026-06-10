// Simple in-memory sliding-window rate limiter.
// For a single-instance MVP this is sufficient. When scaling to multiple
// instances, swap the Map for Redis/Upstash with the same interface.

type Bucket = { count: number; resetAt: number };

const store = new Map<string, Bucket>();

// Periodic cleanup of expired buckets to avoid unbounded growth.
let lastSweep = Date.now();
function sweep() {
  const now = Date.now();
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, b] of store) {
    if (b.resetAt < now) store.delete(key);
  }
}

export type RateLimitResult = { ok: boolean; remaining: number; resetIn: number };

/**
 * @param key      unique identifier (e.g. `auth:${ip}` or `msg:${userId}`)
 * @param limit    max requests in the window
 * @param windowMs window size in milliseconds
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  sweep();
  const now = Date.now();
  const bucket = store.get(key);

  if (!bucket || bucket.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, resetIn: windowMs };
  }

  if (bucket.count >= limit) {
    return { ok: false, remaining: 0, resetIn: bucket.resetAt - now };
  }

  bucket.count++;
  return { ok: true, remaining: limit - bucket.count, resetIn: bucket.resetAt - now };
}

// Extract client IP from a Next.js request (best-effort behind proxies).
export function getClientIp(req: Request): string {
  const h = req.headers;
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}
