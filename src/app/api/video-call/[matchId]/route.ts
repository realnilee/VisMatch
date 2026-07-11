import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createRoomToken, deleteRoom } from "@/lib/livekit";
import { pusherServer, chatChannel, messageEvent, callInitiatedEvent, callEndedEvent } from "@/lib/pusher-server";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

type Params = { params: Promise<{ matchId: string }> };

// POST — initiate a video call (caller only)
export async function POST(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { matchId } = await params;
  const userId = session.user.id;

  // 10/min per user — prevents call-spam abuse
  const rl = await rateLimit(`video-call:${userId}`, 10, 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Слишком часто" }, { status: 429 });

  const match = await db.match.findUnique({
    where: { id: matchId },
    include: {
      userA: { include: { profile: { select: { displayName: true, avatarUrl: true } } } },
      userB: { include: { profile: { select: { displayName: true, avatarUrl: true } } } },
    },
  });

  if (!match || (match.userAId !== userId && match.userBId !== userId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const me = match.userAId === userId ? match.userA : match.userB;
  const partner = match.userAId === userId ? match.userB : match.userA;
  const roomName = `call-${matchId}`;

  const token = await createRoomToken(roomName, userId, me.profile?.displayName ?? "Пользователь");

  // Notify partner via Pusher
  await pusherServer.trigger(chatChannel(matchId), callInitiatedEvent, {
    callerId: userId,
    callerName: me.profile?.displayName ?? "Пользователь",
    callerAvatar: me.profile?.avatarUrl ?? null,
    roomName,
    partnerId: partner.id,
  }).catch(() => {});

  return NextResponse.json({ token, roomName, livekitUrl: process.env.LIVEKIT_URL });
}

// DELETE — end / decline the call; body: { duration?: number, missed?: boolean }
export async function DELETE(req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { matchId } = await params;
  const userId = session.user.id;

  const body = await req.json().catch(() => ({}));
  const missed = body.missed === true;
  const duration = typeof body.duration === "number" ? Math.max(0, Math.floor(body.duration)) : 0;

  const roomName = `call-${matchId}`;

  // Save a call-log system message visible to both participants
  const content = missed ? "__call:missed__" : `__call:${duration}__`;
  const saved = await db.message.create({
    data: { matchId, senderId: userId, content },
    select: { id: true, content: true, senderId: true, isRead: true, createdAt: true },
  });

  await Promise.all([
    deleteRoom(roomName).catch(() => {}),
    pusherServer.trigger(chatChannel(matchId), callEndedEvent, { endedBy: userId }).catch(() => {}),
    pusherServer.trigger(chatChannel(matchId), messageEvent, saved).catch(() => {}),
  ]);

  return NextResponse.json({ ok: true });
}
