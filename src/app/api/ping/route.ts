import { db } from "@/lib/db";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Lightweight keep-alive — hit this every 4 min to prevent Supabase from sleeping
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
