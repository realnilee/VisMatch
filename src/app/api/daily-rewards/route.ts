import { auth } from "@/auth";
import { rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";
import { checkLoginStreak } from "@/lib/daily-rewards";

// POST /api/daily-rewards — check and update login streak, return reward
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ ok: false }, { status: 401 });

  // 5/hr per user — streak logic prevents double-claiming, this guards against spam
  const rl = await rateLimit(`daily-rewards:${session.user.id}`, 5, 60 * 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 });

  const result = await checkLoginStreak(session.user.id);
  return NextResponse.json({ ok: true, ...result });
}
