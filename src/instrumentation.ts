/**
 * Next.js instrumentation hook — runs ONCE when the server process starts.
 * https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 *
 * Runs in: Node.js runtime only (not Edge).
 * Runs once per cold start — not per request, not per build worker.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // ── ENV validation ────────────────────────────────────────────────────────
  const { validateEnv } = await import("@/lib/env");
  validateEnv();

  // ── Sentry (uncomment after `npm install @sentry/nextjs + npx @sentry/wizard`) ──
  // import * as Sentry from "@sentry/nextjs";
  // Sentry.init({
  //   dsn: process.env.SENTRY_DSN,
  //   tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,
  //   environment: process.env.NODE_ENV,
  //   release: process.env.VERCEL_GIT_COMMIT_SHA,
  //   integrations: [Sentry.prismaIntegration()],
  // });

  // ── OpenTelemetry / Vercel Speed Insights (optional) ──────────────────────
  // import { registerOTel } from "@vercel/otel";
  // registerOTel({ serviceName: "vismatch" });
}

// Sentry error handler for Next.js 15+ App Router
// Uncomment after installing @sentry/nextjs:
// export const onRequestError = Sentry.captureRequestError;
