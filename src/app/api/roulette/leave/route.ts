import { auth } from "@/auth";
import { db } from "@/lib/db";
import { pusherServer, rouletteChannel, partnerLeftEvent } from "@/lib/pusher-server";
import { deleteRoom } from "@/lib/livekit";
import { NextResponse } from "next/server";

// POST /api/roulette/leave
// Removes user from queue or ends active session.
// Notifies partner if they were in a matched room.
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  const entry = await db.rouletteQueue.findUnique({ where: { userId } });

  if (entry) {
    // If matched, notify partner and clean up the LiveKit room
    if (entry.status === "matched" && entry.partnerId && entry.roomName) {
      await pusherServer.trigger(
        rouletteChannel(entry.partnerId),
        partnerLeftEvent,
        { userId }
      ).catch(() => {});

      // Also clean partner's queue entry if still present
      await db.rouletteQueue.deleteMany({ where: { userId: entry.partnerId } }).catch(() => {});

      // Delete LiveKit room (async, non-blocking)
      deleteRoom(entry.roomName).catch(() => {});
    }

    await db.rouletteQueue.delete({ where: { userId } }).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
