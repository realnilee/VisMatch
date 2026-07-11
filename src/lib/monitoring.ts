/**
 * Centralised error capture — wraps logError() and is Sentry-ready.
 *
 * Usage (server-side):
 *   import { captureError } from "@/lib/monitoring";
 *   captureError(err, { route: "/api/feed", userId });
 *
 * To enable Sentry:
 *   1. npm install @sentry/nextjs
 *   2. npx @sentry/wizard@latest -i nextjs
 *   3. Set SENTRY_DSN in .env.local
 *   4. Uncomment the Sentry.captureException lines below.
 */

import { logError } from "@/lib/error-log";

type CaptureOpts = {
  route?: string;
  userId?: string | null;
  statusCode?: number;
  extra?: Record<string, unknown>;
};

export function captureError(err: unknown, opts: CaptureOpts = {}): void {
  const error = err instanceof Error ? err : new Error(String(err));

  // ── DB error log (always) ──────────────────────────────────────────────────
  logError({
    message: error.message,
    stack: error.stack,
    route: opts.route,
    userId: opts.userId,
    statusCode: opts.statusCode ?? 500,
  }).catch(() => {});

  // ── Sentry (uncomment after `npm install @sentry/nextjs`) ─────────────────
  // import * as Sentry from "@sentry/nextjs";
  // Sentry.withScope((scope) => {
  //   if (opts.userId)  scope.setUser({ id: opts.userId });
  //   if (opts.route)   scope.setTag("route", opts.route);
  //   if (opts.extra)   scope.setExtras(opts.extra);
  //   Sentry.captureException(error);
  // });

  // ── Console (dev only) ────────────────────────────────────────────────────
  if (process.env.NODE_ENV !== "production") {
    console.error(`[${opts.route ?? "unknown"}]`, error.message, error.stack?.slice(0, 300));
  }
}

/**
 * Track a server-side business event (payments, matches, etc.).
 * Currently a no-op — replace with PostHog server SDK or Segment when ready.
 */
export function captureEvent(
  event: string,
  _props?: Record<string, string | number | boolean | null>
): void {
  // PostHog server SDK (uncomment after npm install posthog-node):
  // const client = new PostHog(process.env.NEXT_PUBLIC_POSTHOG_KEY!, { host: "https://eu.i.posthog.com" });
  // client.capture({ distinctId: props?.userId as string ?? "server", event, properties: props });
  // client.shutdownAsync();

  if (process.env.NODE_ENV !== "production") {
    console.log(`[event] ${event}`);
  }
}
