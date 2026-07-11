import { auth } from "@/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ ok: false }, { status: 401 });

  // 4/min per user — heartbeat interval should be ≥15s
  const rl = await rateLimit(`presence:${session.user.id}`, 4, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 });

  await db.profile.update({
    where: { userId: session.user.id },
    data: { isOnline: true, lastSeen: new Date() },
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ ok: false }, { status: 401 });

  await db.profile.update({
    where: { userId: session.user.id },
    data: { isOnline: false, lastSeen: new Date() },
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}
