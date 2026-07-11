import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createRoomToken } from "@/lib/livekit";
import { pusherServer, chatChannel, callAcceptedEvent } from "@/lib/pusher-server";
import { NextRequest, NextResponse } from "next/server";

type Params = { params: Promise<{ matchId: string }> };

// POST — accept a call and get a LiveKit token
export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { matchId } = await params;
  const userId = session.user.id;

  const match = await db.match.findUnique({
    where: { id: matchId },
    include: {
      userA: { include: { profile: { select: { displayName: true } } } },
      userB: { include: { profile: { select: { displayName: true } } } },
    },
  });

  if (!match || (match.userAId !== userId && match.userBId !== userId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const me = match.userAId === userId ? match.userA : match.userB;
  const roomName = `call-${matchId}`;

  const token = await createRoomToken(roomName, userId, me.profile?.displayName ?? "Пользователь");

  // Notify caller that partner accepted
  await pusherServer.trigger(chatChannel(matchId), callAcceptedEvent, { acceptedBy: userId }).catch(() => {});

  return NextResponse.json({ token, roomName, livekitUrl: process.env.LIVEKIT_URL });
}
