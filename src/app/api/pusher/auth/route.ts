import { auth } from "@/auth";
import { db } from "@/lib/db";
import { pusherServer } from "@/lib/pusher-server";
import { NextRequest, NextResponse } from "next/server";

// Pusher private channel auth
// Allowed channels:
//   private-chat-{matchId}    — only verified match members (DB-checked)
//   private-user-{userId}     — only the matching user
//   private-roulette-{userId} — only the matching user
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.text();
  const params = new URLSearchParams(body);
  const socketId = params.get("socket_id");
  const channelName = params.get("channel_name");

  if (!socketId || !channelName) {
    return NextResponse.json({ error: "Missing params" }, { status: 400 });
  }

  const userId = session.user.id;

  // Personal notification / roulette channels — only for the owning user
  if (
    channelName === `private-user-${userId}` ||
    channelName === `private-roulette-${userId}`
  ) {
    return NextResponse.json(
      pusherServer.authorizeChannel(socketId, channelName, { user_id: userId })
    );
  }

  // Chat channels — verify the requesting user is actually a member of this match
  if (channelName.startsWith("private-chat-")) {
    const matchId = channelName.slice("private-chat-".length);
    const match = await db.match.findUnique({
      where: { id: matchId },
      select: { userAId: true, userBId: true },
    });
    if (!match || (match.userAId !== userId && match.userBId !== userId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json(
      pusherServer.authorizeChannel(socketId, channelName, { user_id: userId })
    );
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
