"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { scheduleBotReply } from "@/lib/bot-engine";
import {
  pusherServer,
  chatChannel, messageEvent,
  userChannel, notificationEvent,
  giftReceivedEvent, balanceUpdatedEvent,
} from "@/lib/pusher-server";

export type GiftCatalogItem = {
  id: string;
  name: string;
  slug: string;
  emoji: string;
  price: number;
  sortOrder: number;
  imageUrl: string | null;
};

export type ReceivedGift = {
  id: string;
  createdAt: string;
  message: string | null;
  matchId: string | null;
  gift: { name: string; slug: string; emoji: string; imageUrl: string | null };
  sender: {
    id: string;
    profile: { displayName: string; avatarUrl: string | null } | null;
  };
};

// ── Catalog ───────────────────────────────────────────────────────────────────

export async function getGiftCatalog(): Promise<GiftCatalogItem[]> {
  const gifts = await db.gift.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true, emoji: true, price: true, sortOrder: true, imageUrl: true },
  });
  return gifts;
}

// ── Balance ───────────────────────────────────────────────────────────────────

export async function getMyBalance(): Promise<number> {
  const session = await auth();
  if (!session?.user?.id) return 0;

  const bal = await db.coinBalance.findUnique({
    where: { userId: session.user.id },
    select: { balance: true },
  });
  return bal?.balance ?? 0;
}

// Upsert a balance record (called on first use if user has none)
async function ensureBalance(userId: string) {
  return db.coinBalance.upsert({
    where: { userId },
    create: { userId, balance: 0 },
    update: {},
  });
}

// ── Send Gift ─────────────────────────────────────────────────────────────────

type SendGiftInput = {
  receiverId: string;
  giftId: string;
  message?: string;
  matchId?: string;
};

export async function sendGift(input: SendGiftInput) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Не авторизован" };

  const senderId = session.user.id;

  if (senderId === input.receiverId) return { error: "Нельзя отправить подарок себе" };

  const [gift, balance, senderProfile] = await Promise.all([
    db.gift.findUnique({
      where: { id: input.giftId },
      select: { id: true, name: true, slug: true, emoji: true, price: true, isActive: true, imageUrl: true },
    }),
    db.coinBalance.findUnique({ where: { userId: senderId }, select: { id: true, balance: true } }),
    db.profile.findUnique({
      where: { userId: senderId },
      select: { displayName: true, avatarUrl: true },
    }),
  ]);

  if (!gift || !gift.isActive) return { error: "Подарок не найден" };

  const currentBalance = balance?.balance ?? 0;
  if (currentBalance < gift.price) return { error: "Недостаточно монет" };

  const balanceRecord = balance ?? await ensureBalance(senderId);

  // Transactional: create gift + transaction record + decrement balance
  const [userGift, , updatedBalance] = await db.$transaction([
    db.userGift.create({
      data: {
        giftId: gift.id,
        senderId,
        receiverId: input.receiverId,
        message: input.message?.trim() || null,
        matchId: input.matchId || null,
      },
    }),
    db.coinTransaction.create({
      data: {
        userId: senderId,
        balanceId: balanceRecord.id,
        amount: -gift.price,
        type: "GIFT_SENT",
        description: `Подарок "${gift.name}"`,
      },
    }),
    db.coinBalance.update({
      where: { userId: senderId },
      data: { balance: { decrement: gift.price } },
    }),
  ]);

  // If sent in chat context — save as a system message in chat history
  if (input.matchId) {
    const giftContent = `__gift:${gift.slug}:${gift.emoji}:${gift.name}__`;
    const msg = await db.message.create({
      data: { matchId: input.matchId, senderId, content: giftContent },
      select: { id: true, content: true, senderId: true, isRead: true, createdAt: true },
    });
    await pusherServer.trigger(chatChannel(input.matchId), messageEvent, msg).catch(() => {});
  }

  // Notification for receiver
  const notifLink = input.matchId ? `/matches/${input.matchId}` : `/users/${senderId}`;
  const notifTitle = "🎁 Новый подарок!";
  const notifBody = `${senderProfile?.displayName ?? "Кто-то"} подарил вам «${gift.name}»`;

  await db.notification.create({
    data: {
      userId: input.receiverId,
      type: "GIFT_RECEIVED",
      title: notifTitle,
      body: notifBody,
      link: notifLink,
      fromUserId: senderId,
    },
  });

  // Pusher: gift notification to receiver
  await pusherServer.trigger(userChannel(input.receiverId), giftReceivedEvent, {
    userGiftId: userGift.id,
    giftName: gift.name,
    giftEmoji: gift.emoji,
    giftSlug: gift.slug,
    giftImageUrl: gift.imageUrl ?? null,
    senderName: senderProfile?.displayName ?? "Кто-то",
    senderAvatar: senderProfile?.avatarUrl ?? null,
    senderId,
    message: input.message?.trim() || null,
    matchId: input.matchId || null,
    createdAt: userGift.createdAt.toISOString(),
  }).catch(() => {});

  // Pusher: balance update to sender
  await pusherServer.trigger(userChannel(senderId), balanceUpdatedEvent, {
    balance: updatedBalance.balance,
  }).catch(() => {});

  // Pusher: notification to receiver's bell
  await pusherServer.trigger(userChannel(input.receiverId), notificationEvent, {
    type: "GIFT_RECEIVED",
    title: notifTitle,
    body: notifBody,
    link: notifLink,
    fromUserId: senderId,
    fromName: senderProfile?.displayName ?? null,
    fromAvatar: senderProfile?.avatarUrl ?? null,
    createdAt: new Date().toISOString(),
  }).catch(() => {});

  // Low coins warning (< 50) — at most once per 12h
  if (updatedBalance.balance < 50) {
    const since12h = new Date(Date.now() - 12 * 3600_000);
    const alreadyNotified = await db.notification.findFirst({
      where: {
        userId: senderId,
        type: "SYSTEM",
        title: "Монеты заканчиваются",
        createdAt: { gte: since12h },
      },
      select: { id: true },
    });
    if (!alreadyNotified) {
      await db.notification.create({
        data: {
          userId: senderId,
          type: "SYSTEM",
          title: "Монеты заканчиваются",
          body: `У вас осталось ${updatedBalance.balance} монет. Пополните кошелёк в магазине.`,
          link: "/shop",
        },
      });
    }
  }

  // If receiver is a bot — schedule a gift reaction reply
  if (input.matchId) {
    const receiver = await db.user.findUnique({ where: { id: input.receiverId }, select: { isBot: true } });
    if (receiver?.isBot) {
      scheduleBotReply(input.matchId, input.receiverId, senderId).catch(() => {});
    }
  }

  return { ok: true, newBalance: updatedBalance.balance };
}

// ── Received gifts for profile page ──────────────────────────────────────────

export async function getReceivedGifts(userId: string, limit = 20): Promise<ReceivedGift[]> {
  const gifts = await db.userGift.findMany({
    where: { receiverId: userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      createdAt: true,
      message: true,
      matchId: true,
      gift: { select: { name: true, slug: true, emoji: true, imageUrl: true } },
      sender: {
        select: {
          id: true,
          profile: { select: { displayName: true, avatarUrl: true } },
        },
      },
    },
  });
  return gifts.map((g) => ({ ...g, createdAt: g.createdAt.toISOString() }));
}

// ── Admin stats ───────────────────────────────────────────────────────────────

export async function getAdminGiftStats() {
  const [totalGifts, totalCoinsSpent, topGifts, topSenders] = await Promise.all([
    db.userGift.count(),
    db.coinTransaction.aggregate({
      where: { type: "GIFT_SENT" },
      _sum: { amount: true },
    }),
    db.userGift.groupBy({
      by: ["giftId"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 10,
    }),
    db.coinTransaction.groupBy({
      by: ["userId"],
      where: { type: "GIFT_SENT" },
      _sum: { amount: true },
      orderBy: { _sum: { amount: "asc" } }, // most negative = most spent
      take: 10,
    }),
  ]);

  const giftIds = topGifts.map((g) => g.giftId);
  const giftsInfo = await db.gift.findMany({
    where: { id: { in: giftIds } },
    select: { id: true, name: true, emoji: true, price: true },
  });
  const giftsMap = Object.fromEntries(giftsInfo.map((g) => [g.id, g]));

  const senderIds = topSenders.map((s) => s.userId);
  const sendersInfo = await db.profile.findMany({
    where: { userId: { in: senderIds } },
    select: { userId: true, displayName: true, avatarUrl: true },
  });
  const sendersMap = Object.fromEntries(sendersInfo.map((s) => [s.userId, s]));

  return {
    totalGifts,
    totalCoinsSpent: Math.abs(totalCoinsSpent._sum.amount ?? 0),
    topGifts: topGifts.map((g) => ({
      ...giftsMap[g.giftId],
      count: g._count.id,
    })),
    topSenders: topSenders.map((s) => ({
      userId: s.userId,
      profile: sendersMap[s.userId] ?? null,
      coinsSpent: Math.abs(s._sum.amount ?? 0),
    })),
  };
}
