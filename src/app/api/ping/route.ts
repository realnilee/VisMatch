import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// GET /api/ping — lightweight keep-alive + health check
// Returns 200 { ok: true } when DB is reachable, 503 otherwise.
// Called by DbKeepAlive component every 4 min to prevent connection pool timeout.
export async function GET() {
  const start = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, db: "up", latency: Date.now() - start });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown";
    return NextResponse.json({ ok: false, db: "down", error: msg }, { status: 503 });
  }
}
