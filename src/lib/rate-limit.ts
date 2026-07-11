export type RateLimitResult = { ok: boolean; remaining: number; resetIn: number };

// ── Interface ─────────────────────────────────────────────────────────────────
// Async so Redis-backed implementations (Upstash) work without changing callers.
export interface RateLimiter {
  check(key: string, limit: number, windowMs: number): Promise<RateLimitResult>;
}

// ── InMemoryRateLimiter ───────────────────────────────────────────────────────
type Bucket = { count: number; resetAt: number };

export class InMemoryRateLimiter implements RateLimiter {
  private readonly store = new Map<string, Bucket>();
  private lastSweep = Date.now();

  private sweep() {
    const now = Date.now();
    if (now - this.lastSweep < 60_000) return;
    this.lastSweep = now;
    for (const [key, b] of this.store) {
      if (b.resetAt < now) this.store.delete(key);
    }
  }

  async check(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
    this.sweep();
    const now = Date.now();
    const bucket = this.store.get(key);

    if (!bucket || bucket.resetAt < now) {
      this.store.set(key, { count: 1, resetAt: now + windowMs });
      return { ok: true, remaining: limit - 1, resetIn: windowMs };
    }

    if (bucket.count >= limit) {
      return { ok: false, remaining: 0, resetIn: bucket.resetAt - now };
    }

    bucket.count++;
    return { ok: true, remaining: limit - bucket.count, resetIn: bucket.resetAt - now };
  }
}

// ── UpstashRateLimiter (готов к подключению) ──────────────────────────────────
// npm install @upstash/ratelimit @upstash/redis
// .env: UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
//
// import { Ratelimit } from "@upstash/ratelimit";
// import { Redis } from "@upstash/redis";
//
// export class UpstashRateLimiter implements RateLimiter {
//   private clients = new Map<string, Ratelimit>();
//
//   private getClient(limit: number, windowMs: number): Ratelimit {
//     const key = `${limit}:${windowMs}`;
//     if (!this.clients.has(key)) {
//       this.clients.set(key, new Ratelimit({
//         redis: Redis.fromEnv(),
//         limiter: Ratelimit.slidingWindow(limit, `${windowMs} ms`),
//       }));
//     }
//     return this.clients.get(key)!;
//   }
//
//   async check(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
//     const { success, remaining, reset } = await this.getClient(limit, windowMs).limit(key);
//     return { ok: success, remaining, resetIn: reset - Date.now() };
//   }
// }

// ── Singleton ─────────────────────────────────────────────────────────────────
// Чтобы перейти на Upstash — заменить InMemoryRateLimiter на UpstashRateLimiter здесь.
const globalForRl = globalThis as unknown as { rateLimiter?: RateLimiter };

export const rateLimiter: RateLimiter =
  globalForRl.rateLimiter ?? new InMemoryRateLimiter();

if (process.env.NODE_ENV !== "production") globalForRl.rateLimiter = rateLimiter;

// ── Convenience wrapper (обратная совместимость) ──────────────────────────────
export function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  return rateLimiter.check(key, limit, windowMs);
}

// ── getClientIp ───────────────────────────────────────────────────────────────
export function getClientIp(req: Request): string {
  const h = req.headers;
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}
