"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { pusherServer, userChannel, notificationEvent, matchCreatedEvent } from "@/lib/pusher-server";
import { resolvePlan } from "@/lib/profile-utils";
import { canDoLike, canDoSuperLike, incrementLike, incrementSuperLike } from "@/lib/daily-limits";
import { redirect } from "next/navigation";

export type LikeResult =
  | { type: "liked" }
  | { type: "matched"; matchId: string; matchedUser: { displayName: string; avatarUrl: string | null } }
  | { type: "skipped" }
  | { type: "declined" }
  | { type: "plan_required" }
  | { type: "limit_reached" };

export async function likeUser(toUserId: string, isSuperLike = false): Promise<LikeResult> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const fromUserId = session.user.id;

  // Check if this like already exists (re-like / upgrade to superLike)
  const existing = await db.like.findUnique({
    where: { fromUserId_toUserId: { fromUserId, toUserId } },
    select: { isSuperLike: true, status: true },
  });

  // Daily limit checks — only for new likes
  if (!existing) {
    const sub = await db.subscription.findUnique({
      where: { userId: fromUserId },
      select: { plan: true, isActive: true, endDate: true },
    });
    const plan = resolvePlan(sub ?? null);

    if (isSuperLike) {
      if (!await canDoSuperLike(fromUserId, plan)) {
        if (plan !== "FREE") {
          // Notify "superLikes exhausted" at most once per day
          const since = new Date(Date.now() - 24 * 3600_000);
          const exists = await db.notification.findFirst({
            where: { userId: fromUserId, type: "SYSTEM", title: "Суперлайки закончились", createdAt: { gte: since } },
            select: { id: true },
          });
          if (!exists) {
            await db.notification.create({
              data: {
                userId: fromUserId,
                type: "SYSTEM",
                title: "Суперлайки закончились",
                body: "Суперлайки на сегодня исчерпаны. Обновятся завтра или перейди на VIP.",
                link: "/premium",
              },
            }).catch(() => {});
          }
        }
        return plan === "FREE" ? { type: "plan_required" } : { type: "limit_reached" };
      }
    } else {
      if (!await canDoLike(fromUserId, plan)) {
        // Notify "likes exhausted" at most once per day
        const since = new Date(Date.now() - 24 * 3600_000);
        const exists = await db.notification.findFirst({
          where: { userId: fromUserId, type: "SYSTEM", title: "Лайки на сегодня закончились", createdAt: { gte: since } },
          select: { id: true },
        });
        if (!exists) {
          await db.notification.create({
            data: {
              userId: fromUserId,
              type: "SYSTEM",
              title: "Лайки на сегодня закончились",
              body: "Ваш дневной лимит лайков исчерпан. Новые лайки появятся завтра.",
              link: "/premium",
            },
          }).catch(() => {});
        }
        return { type: "limit_reached" };
      }
    }
  }

  const [a, b] = [fromUserId, toUserId].sort();
  const existingMatch = await db.match.findUnique({
    where: { userAId_userBId: { userAId: a, userBId: b } },
    select: { id: true },
  });

  await db.like.upsert({
    where: { fromUserId_toUserId: { fromUserId, toUserId } },
    create: { fromUserId, toUserId, isSuperLike, status: "PENDING" },
    update: isSuperLike && !existing?.isSuperLike ? { isSuperLike: true } : {},
  });

  // Increment daily usage for new likes only
  if (!existing) {
    if (isSuperLike) await incrementSuperLike(fromUserId).catch(() => {});
    else await incrementLike(fromUserId).catch(() => {});
  }

  // LIKE / SUPERLIKE notification — only on genuinely new likes
  if (!existing && !existingMatch) {
    const fromProfile = await db.profile.findUnique({
      where: { userId: fromUserId },
      select: { displayName: true, avatarUrl: true },
    });

    const type = isSuperLike ? ("SUPERLIKE" as const) : ("LIKE" as const);
    const title = isSuperLike ? "Суперлайк! ⭐" : "Новый лайк ❤️";
    const body = isSuperLike
      ? `${fromProfile?.displayName ?? "Кто-то"} суперлайкнул(а) тебя`
      : `${fromProfile?.displayName ?? "Кто-то"} лайкнул(а) тебя`;

    const link = `/matches?tab=likes&from=${fromUserId}`;

    await db.notification.create({
      data: { userId: toUserId, type, title, body, link, fromUserId },
    });

    await pusherServer
      .trigger(userChannel(toUserId), notificationEvent, {
        type, title, body, link, fromUserId,
        fromName: fromProfile?.displayName ?? null,
        fromAvatar: fromProfile?.avatarUrl ?? null,
        createdAt: new Date().toISOString(),
      })
      .catch(() => {});
  }

  // Mutual like → create match
  const mutual = await db.like.findUnique({
    where: { fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId } },
  });

  if (mutual) {
    const match = await db.match.upsert({
      where: { userAId_userBId: { userAId: a, userBId: b } },
      create: { userAId: a, userBId: b },
      update: {},
    });

    await db.like.updateMany({
      where: {
        OR: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      },
      data: { status: "ACCEPTED" },
    });

    const [fromProfile, toProfile] = await Promise.all([
      db.profile.findUnique({ where: { userId: fromUserId }, select: { displayName: true, avatarUrl: true } }),
      db.profile.findUnique({ where: { userId: toUserId },   select: { displayName: true, avatarUrl: true } }),
    ]);

    if (!existingMatch) {
      const matchLink = `/matches/${match.id}`;

      await db.notification.createMany({
        data: [
          { userId: toUserId,   type: "MATCH", title: "Мэтч! 💜", body: `Ты и ${fromProfile?.displayName ?? "кто-то"} понравились друг другу`, link: matchLink, fromUserId },
          { userId: fromUserId, type: "MATCH", title: "Мэтч! 💜", body: `Ты и ${toProfile?.displayName ?? "кто-то"} понравились друг другу`,  link: matchLink, fromUserId: toUserId },
        ],
      });

      await Promise.all([
        pusherServer.trigger(userChannel(toUserId),   matchCreatedEvent, { matchId: match.id, partner: { displayName: fromProfile?.displayName, avatarUrl: fromProfile?.avatarUrl } }).catch(() => {}),
        pusherServer.trigger(userChannel(fromUserId), matchCreatedEvent, { matchId: match.id, partner: { displayName: toProfile?.displayName,   avatarUrl: toProfile?.avatarUrl   } }).catch(() => {}),
      ]);
    }

    return {
      type: "matched",
      matchId: match.id,
      matchedUser: { displayName: toProfile?.displayName ?? "Пользователь", avatarUrl: toProfile?.avatarUrl ?? null },
    };
  }

  return { type: "liked" };
}

export async function respondToLike(
  likeId: string,
  action: "accept" | "decline"
): Promise<LikeResult> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const like = await db.like.findFirst({
    where: { id: likeId, toUserId: userId, status: "PENDING" },
    select: { id: true, fromUserId: true },
  });
  if (!like) return { type: "skipped" };

  if (action === "decline") {
    await db.like.update({ where: { id: likeId }, data: { status: "DECLINED" } });
    return { type: "declined" };
  }

  await db.like.update({ where: { id: likeId }, data: { status: "ACCEPTED" } });
  return likeUser(like.fromUserId, false);
}

export async function skipUser(toUserId: string): Promise<LikeResult> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  await db.skip.upsert({
    where: { fromUserId_toUserId: { fromUserId: session.user.id, toUserId } },
    create: { fromUserId: session.user.id, toUserId },
    update: {},
  });

  return { type: "skipped" };
}
