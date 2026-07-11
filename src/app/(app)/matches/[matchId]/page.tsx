import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { resolvePlan, isEffectivelyOnline } from "@/lib/profile-utils";
import { ChatClient } from "./ChatClient";

export const dynamic = "force-dynamic";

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
      userA: { include: { profile: { select: { displayName: true, avatarUrl: true, isOnline: true, lastSeen: true, isVerified: true } }, subscription: { select: { plan: true, isActive: true, endDate: true } } } },
      userB: { include: { profile: { select: { displayName: true, avatarUrl: true, isOnline: true, lastSeen: true, isVerified: true } }, subscription: { select: { plan: true, isActive: true, endDate: true } } } },
    },
  });

  if (!match) notFound();

  const partnerUser = match.userAId === userId ? match.userB : match.userA;
  const partnerProfile = partnerUser.profile;
  const partnerPlan = resolvePlan(partnerUser.subscription ?? null);

  // Load newest 30 messages (desc → reverse for display order oldest→newest)
  const rawMessages = await db.message.findMany({
    where: { matchId },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, content: true, senderId: true, isRead: true, createdAt: true },
  });
  const messages = rawMessages.reverse();

  // Count total to know if there are older messages above
  const totalCount = await db.message.count({ where: { matchId } });

  // Mark incoming messages as read on page load
  await db.message.updateMany({
    where: { matchId, senderId: { not: userId }, isRead: false },
    data: { isRead: true },
  });

  // Load gift catalog + user's coin balance
  const [gifts, balanceRecord] = await Promise.all([
    db.gift.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true, emoji: true, price: true, sortOrder: true, imageUrl: true },
    }),
    db.coinBalance.findUnique({ where: { userId }, select: { balance: true } }),
  ]);

  return (
    <ChatClient
      matchId={matchId}
      currentUserId={userId}
      partner={{
        id: partnerUser.id,
        displayName: partnerProfile?.displayName ?? partnerUser.email ?? "Пользователь",
        avatarUrl: partnerProfile?.avatarUrl ?? null,
        isOnline: isEffectivelyOnline(partnerProfile?.isOnline ?? false, partnerProfile?.lastSeen ?? null),
        lastSeen: partnerProfile?.lastSeen?.toISOString() ?? null,
        isVerified: partnerProfile?.isVerified ?? false,
        plan: partnerPlan,
      }}
      initialMessages={messages.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      }))}
      hasMore={totalCount > 30}
      initialCursor={messages.length > 0 ? messages[0].id : null}
      gifts={gifts}
      coinBalance={balanceRecord?.balance ?? 0}
    />
  );
}
