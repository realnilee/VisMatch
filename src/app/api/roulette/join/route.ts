import { auth } from "@/auth";
import { db } from "@/lib/db";
import { pusherServer, rouletteChannel, matchFoundEvent } from "@/lib/pusher-server";
import { createRoomToken, generateRoomName } from "@/lib/livekit";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

type RouletteFilters = {
  genders?: string[];
  ageMin?: number;
  ageMax?: number;
};

function calcAge(birthDate: Date | null): number | null {
  if (!birthDate) return null;
  return Math.floor((Date.now() - new Date(birthDate).getTime()) / (365.25 * 24 * 3600 * 1000));
}

function filtersMatch(
  myFilters: RouletteFilters,
  myGender: string,
  myAge: number | null,
  partnerFilters: RouletteFilters,
  partnerGender: string,
  partnerAge: number | null
): boolean {
  // Check if I accept partner's gender
  if (myFilters.genders?.length && !myFilters.genders.includes(partnerGender)) return false;
  // Check if partner accepts my gender
  if (partnerFilters.genders?.length && !partnerFilters.genders.includes(myGender)) return false;
  // Check if partner's age fits my preference
  if (partnerAge !== null) {
    if (myFilters.ageMin != null && partnerAge < myFilters.ageMin) return false;
    if (myFilters.ageMax != null && partnerAge > myFilters.ageMax) return false;
  }
  // Check if my age fits partner's preference
  if (myAge !== null) {
    if (partnerFilters.ageMin != null && myAge < partnerFilters.ageMin) return false;
    if (partnerFilters.ageMax != null && myAge > partnerFilters.ageMax) return false;
  }
  return true;
}

// POST /api/roulette/join
// Adds user to matchmaking queue. If a compatible partner is waiting, creates a room immediately.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  // Abuse protection: max 20 join/skip actions per minute (prevents rapid-skip abuse)
  const rl = await rateLimit(`roulette:${userId}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком быстро. Подождите немного." }, { status: 429 });
  }
  const body = await req.json().catch(() => ({}));
  const filters: RouletteFilters = body.filters ?? {};

  // Load user profile for display name and matchmaking
  const profile = await db.profile.findUnique({
    where: { userId },
    select: { displayName: true, avatarUrl: true, city: true, gender: true, birthDate: true, isVerified: true },
  });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const myAge = calcAge(profile.birthDate);

  // Remove any stale queue entry for this user first
  await db.rouletteQueue.deleteMany({ where: { userId } });

  // Load all waiting users (FIFO order) and pick first compatible one
  const waitingEntries = await db.rouletteQueue.findMany({
    where: { status: "waiting", userId: { not: userId } },
    orderBy: { joinedAt: "asc" },
    include: {
      user: {
        include: {
          profile: {
            select: { displayName: true, avatarUrl: true, city: true, birthDate: true, gender: true, isVerified: true },
          },
        },
      },
    },
  });

  const partner = waitingEntries.find((entry) => {
    const partnerProfile = entry.user.profile;
    if (!partnerProfile) return false;
    const partnerFilters: RouletteFilters = (() => {
      try { return JSON.parse(entry.filters) as RouletteFilters; } catch { return {}; }
    })();
    const partnerAge = calcAge(partnerProfile.birthDate);
    return filtersMatch(
      filters, profile.gender, myAge,
      partnerFilters, partnerProfile.gender, partnerAge
    );
  }) ?? null;

  if (partner) {
    // Found a partner — create a LiveKit room
    const roomName = generateRoomName();

    // Generate tokens for both participants
    const [myToken, partnerToken] = await Promise.all([
      createRoomToken(roomName, userId, profile.displayName),
      createRoomToken(roomName, partner.userId, partner.user.profile?.displayName ?? "Пользователь"),
    ]);

    const partnerAge = calcAge(partner.user.profile?.birthDate ?? null);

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
        isVerified: profile.isVerified,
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
        isVerified: partner.user.profile?.isVerified ?? false,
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
