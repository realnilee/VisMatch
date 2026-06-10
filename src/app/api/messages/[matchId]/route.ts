import { auth } from "@/auth";
import { db } from "@/lib/db";
import { pusherServer, chatChannel, messageEvent, readEvent } from "@/lib/pusher-server";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

// Verify the session user is part of the match
async function verifyMatchAccess(userId: string, matchId: string) {
  const match = await db.match.findFirst({
    where: {
      id: matchId,
      OR: [{ userAId: userId }, { userBId: userId }],
    },
  });
  return match;
}

// GET /api/messages/[matchId]?cursor=<messageId>&limit=30
// Returns paginated messages for infinite scroll (newest first)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { matchId } = await params;
  const match = await verifyMatchAccess(session.user.id, matchId);
  if (!match) return NextResponse.json({ error: "Match not found" }, { status: 404 });

  const { searchParams } = req.nextUrl;
  const cursor = searchParams.get("cursor");
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "30"), 50);

  const messages = await db.message.findMany({
    where: { matchId },
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      content: true,
      senderId: true,
      isRead: true,
      createdAt: true,
    },
  });

  const hasMore = messages.length > limit;
  const items = hasMore ? messages.slice(0, limit) : messages;

  // Mark incoming messages as read
  await db.message.updateMany({
    where: {
      matchId,
      senderId: { not: session.user.id },
      isRead: false,
    },
    data: { isRead: true },
  });

  // Notify sender that their messages were read
  const otherId = match.userAId === session.user.id ? match.userBId : match.userAId;
  await pusherServer.trigger(chatChannel(matchId), readEvent, {
    readBy: session.user.id,
    matchId,
  }).catch(() => {}); // Don't fail request if Pusher is down

  return NextResponse.json({
    messages: items.reverse(), // Return oldest-first for display
    hasMore,
    nextCursor: hasMore ? items[0].id : null,
    partnerId: otherId,
  });
}

// POST /api/messages/[matchId]
// Send a new message
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Spam protection: max 30 messages per minute per user
  const rl = rateLimit(`msg:${session.user.id}`, 30, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком много сообщений. Подождите немного." }, { status: 429 });
  }

  const { matchId } = await params;
  const match = await verifyMatchAccess(session.user.id, matchId);
  if (!match) return NextResponse.json({ error: "Match not found" }, { status: 404 });

  const body = await req.json();
  const content = (body.content ?? "").trim();
  if (!content || content.length > 2000) {
    return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  }

  const message = await db.message.create({
    data: {
      matchId,
      senderId: session.user.id,
      content,
    },
    select: {
      id: true,
      content: true,
      senderId: true,
      isRead: true,
      createdAt: true,
    },
  });

  // Broadcast to both participants via Pusher
  await pusherServer.trigger(chatChannel(matchId), messageEvent, message)
    .catch(() => {}); // Don't fail if Pusher is temporarily down

  return NextResponse.json(message, { status: 201 });
}

// PATCH /api/messages/[matchId] — mark messages as read
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ matchId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { matchId } = await params;
  const match = await verifyMatchAccess(session.user.id, matchId);
  if (!match) return NextResponse.json({ error: "Match not found" }, { status: 404 });

  await db.message.updateMany({
    where: { matchId, senderId: { not: session.user.id }, isRead: false },
    data: { isRead: true },
  });

  await pusherServer.trigger(chatChannel(matchId), readEvent, {
    readBy: session.user.id,
    matchId,
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}
