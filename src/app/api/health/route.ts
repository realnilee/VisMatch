import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type ServiceCheck = { status: "up" | "down" | "degraded"; latencyMs?: number; error?: string };

// GET /api/health — comprehensive health check for monitoring systems
// Returns 200 if all critical services are healthy, 503 otherwise.
// Use /api/ping for lightweight keep-alives; use this for uptime monitors.
//
// Authorization: pass ?secret=<HEALTH_SECRET> to expose detailed info.
// Without secret: returns only { status, version } (safe for public probes).
export async function GET(req: NextRequest) {
  const secret = process.env.HEALTH_SECRET;
  const authorized = secret && req.nextUrl.searchParams.get("secret") === secret;

  const start = Date.now();
  const checks: Record<string, ServiceCheck> = {};

  // ── Database ─────────────────────────────────────────────────────────────
  const dbStart = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    checks.database = { status: "up", latencyMs: Date.now() - dbStart };
  } catch (e) {
    checks.database = { status: "down", error: (e as Error).message };
  }

  // ── ENV completeness ──────────────────────────────────────────────────────
  const requiredEnvs = [
    "DATABASE_URL", "AUTH_SECRET",
    "PUSHER_APP_ID", "PUSHER_SECRET", "NEXT_PUBLIC_PUSHER_KEY", "NEXT_PUBLIC_PUSHER_CLUSTER",
    "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY",
    "TURNSTILE_SECRET_KEY",
  ];
  const missingEnvs = requiredEnvs.filter((k) => !process.env[k]);
  checks.env = missingEnvs.length === 0
    ? { status: "up" }
    : { status: "down", error: `Missing: ${missingEnvs.join(", ")}` };

  // ── Optional services ─────────────────────────────────────────────────────
  checks.groq     = process.env.GROQ_API_KEY      ? { status: "up" } : { status: "degraded", error: "GROQ_API_KEY not set — bots disabled" };
  checks.livekit  = process.env.LIVEKIT_URL        ? { status: "up" } : { status: "degraded", error: "LIVEKIT_URL not set — roulette disabled" };
  checks.smtp     = process.env.SMTP_HOST          ? { status: "up" } : { status: "degraded", error: "SMTP_HOST not set — email disabled" };
  checks.payments = process.env.YOOKASSA_SHOP_ID   ? { status: "up" } : { status: "degraded", error: "YOOKASSA_SHOP_ID not set — payments disabled" };

  const allCriticalUp = checks.database.status === "up" && checks.env.status === "up";
  const httpStatus = allCriticalUp ? 200 : 503;
  const totalLatency = Date.now() - start;

  if (!authorized) {
    return NextResponse.json(
      { status: allCriticalUp ? "healthy" : "degraded", version: process.env.npm_package_version ?? "unknown" },
      { status: httpStatus }
    );
  }

  return NextResponse.json(
    {
      status: allCriticalUp ? "healthy" : "degraded",
      version: process.env.npm_package_version ?? "unknown",
      totalLatencyMs: totalLatency,
      checks,
      timestamp: new Date().toISOString(),
    },
    { status: httpStatus }
  );
}
