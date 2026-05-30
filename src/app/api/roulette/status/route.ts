import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createRoomToken } from "@/lib/livekit";
import { NextResponse } from "next/server";

// GET /api/roulette/status
// Polls current queue status. Used as fallback if Pusher event is missed.
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  const entry = await db.rouletteQueue.findUnique({
    where: { userId },
    include: {
      user: { include: { profile: { select: { displayName: true } } } },
    },
  });

  if (!entry) return NextResponse.json({ status: "idle" });

  if (entry.status === "waiting") {
    // Check how long they've been waiting
    const waitSeconds = Math.floor((Date.now() - entry.joinedAt.getTime()) / 1000);
    return NextResponse.json({ status: "waiting", waitSeconds });
  }

  if (entry.status === "matched" && entry.roomName && entry.partnerId) {
    // Re-issue token in case the client needs to reconnect
    const profile = await db.profile.findUnique({
      where: { userId },
      select: { displayName: true },
    });
    const partnerProfile = await db.profile.findUnique({
      where: { userId: entry.partnerId },
      select: { displayName: true, avatarUrl: true, city: true, birthDate: true },
    });

    const token = await createRoomToken(
      entry.roomName,
      userId,
      profile?.displayName ?? "Пользователь"
    );

    const partnerAge = partnerProfile?.birthDate
      ? Math.floor((Date.now() - new Date(partnerProfile.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000))
      : null;

    return NextResponse.json({
      status: "matched",
      roomName: entry.roomName,
      token,
      livekitUrl: process.env.LIVEKIT_URL,
      partner: {
        displayName: partnerProfile?.displayName ?? "Пользователь",
        avatarUrl: partnerProfile?.avatarUrl ?? null,
        city: partnerProfile?.city ?? null,
        age: partnerAge,
      },
    });
  }

  return NextResponse.json({ status: "idle" });
}
