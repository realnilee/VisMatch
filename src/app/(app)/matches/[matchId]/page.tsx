import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { ChatClient } from "./ChatClient";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;

  // Verify access and load match with partner profile
  const match = await db.match.findFirst({
    where: {
      id: matchId,
      OR: [{ userAId: userId }, { userBId: userId }],
    },
    include: {
      userA: { include: { profile: { select: { displayName: true, avatarUrl: true, isOnline: true, lastSeen: true } } } },
      userB: { include: { profile: { select: { displayName: true, avatarUrl: true, isOnline: true, lastSeen: true } } } },
    },
  });

  if (!match) notFound();

  const partnerUser = match.userAId === userId ? match.userB : match.userA;
  const partnerProfile = partnerUser.profile;

  // Load initial messages (last 30)
  const messages = await db.message.findMany({
    where: { matchId },
    orderBy: { createdAt: "asc" },
    take: 30,
    select: {
      id: true,
      content: true,
      senderId: true,
      isRead: true,
      createdAt: true,
    },
  });

  // Count total for hasMore detection
  const totalCount = await db.message.count({ where: { matchId } });

  // Mark incoming messages as read on page load
  await db.message.updateMany({
    where: { matchId, senderId: { not: userId }, isRead: false },
    data: { isRead: true },
  });

  return (
    <ChatClient
      matchId={matchId}
      currentUserId={userId}
      partner={{
        id: partnerUser.id,
        displayName: partnerProfile?.displayName ?? partnerUser.email ?? "Пользователь",
        avatarUrl: partnerProfile?.avatarUrl ?? null,
        isOnline: partnerProfile?.isOnline ?? false,
        lastSeen: partnerProfile?.lastSeen?.toISOString() ?? null,
      }}
      initialMessages={messages.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      }))}
      hasMore={totalCount > 30}
      initialCursor={messages.length > 0 ? messages[0].id : null}
    />
  );
}
