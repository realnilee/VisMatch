import { auth } from "@/auth";
import { db } from "@/lib/db";
import { pusherServer, rouletteChannel, matchFoundEvent } from "@/lib/pusher-server";
import { createRoomToken, generateRoomName } from "@/lib/livekit";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

// POST /api/roulette/join
// Adds user to matchmaking queue. If a compatible partner is waiting, creates a room immediately.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  // Abuse protection: max 20 join/skip actions per minute (prevents rapid-skip abuse)
  const rl = rateLimit(`roulette:${userId}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком быстро. Подождите немного." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const filters = body.filters ?? {};

  // Load user profile for display name and matchmaking
  const profile = await db.profile.findUnique({
    where: { userId },
    select: { displayName: true, avatarUrl: true, city: true, gender: true, birthDate: true },
  });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  // Remove any stale queue entry for this user first
  await db.rouletteQueue.deleteMany({ where: { userId } });

  // Try to find a waiting partner
  // Priority: users who have been waiting longest (FIFO)
  const partner = await db.rouletteQueue.findFirst({
    where: {
      status: "waiting",
      userId: { not: userId },
    },
    orderBy: { joinedAt: "asc" },
    include: {
      user: {
        include: {
          profile: {
            select: { displayName: true, avatarUrl: true, city: true, birthDate: true },
          },
        },
      },
    },
  });

  if (partner) {
    // Found a partner — create a LiveKit room
    const roomName = generateRoomName();

    // Generate tokens for both participants
    const [myToken, partnerToken] = await Promise.all([
      createRoomToken(roomName, userId, profile.displayName),
      createRoomToken(roomName, partner.userId, partner.user.profile?.displayName ?? "Пользователь"),
    ]);

    // Calculate partner's age
    const partnerAge = partner.user.profile?.birthDate
      ? Math.floor((Date.now() - new Date(partner.user.profile.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000))
      : null;

    const myAge = profile.birthDate
      ? Math.floor((Date.now() - new Date(profile.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000))
      : null;

    // Update partner's queue entry to matched
    await db.rouletteQueue.update({
      where: { id: partner.id },
      data: { status: "matched", roomName, partnerId: userId },
    });

    // Notify partner via Pusher that a match was found
    await pusherServer.trigger(rouletteChannel(partner.userId), matchFoundEvent, {
      roomName,
      token: partnerToken,
      livekitUrl: process.env.LIVEKIT_URL,
      partner: {
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
        city: profile.city,
        age: myAge,
      },
    }).catch(() => {});

    // Delete partner's queue entry (they're matched)
    await db.rouletteQueue.delete({ where: { id: partner.id } }).catch(() => {});

    return NextResponse.json({
      status: "matched",
      roomName,
      token: myToken,
      livekitUrl: process.env.LIVEKIT_URL,
      partner: {
        displayName: partner.user.profile?.displayName ?? "Пользователь",
        avatarUrl: partner.user.profile?.avatarUrl ?? null,
        city: partner.user.profile?.city ?? null,
        age: partnerAge,
      },
    });
  }

  // No partner found — add to queue and wait
  await db.rouletteQueue.create({
    data: {
      userId,
      status: "waiting",
      filters: JSON.stringify(filters),
    },
  });

  return NextResponse.json({ status: "waiting" });
}
