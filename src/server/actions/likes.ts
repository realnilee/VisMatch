"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";

export type LikeResult =
  | { type: "liked" }
  | { type: "matched"; matchId: string; matchedUser: { displayName: string; avatarUrl: string | null } }
  | { type: "skipped" };

export async function likeUser(toUserId: string): Promise<LikeResult> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const fromUserId = session.user.id;

  // Create like (upsert to avoid duplicates)
  await db.like.upsert({
    where: { fromUserId_toUserId: { fromUserId, toUserId } },
    create: { fromUserId, toUserId },
    update: {},
  });

  // Check mutual like
  const mutual = await db.like.findUnique({
    where: { fromUserId_toUserId: { fromUserId: toUserId, toUserId: fromUserId } },
  });

  if (mutual) {
    // Create match (sorted ids so @@unique works)
    const [a, b] = [fromUserId, toUserId].sort();
    const match = await db.match.upsert({
      where: { userAId_userBId: { userAId: a, userBId: b } },
      create: { userAId: a, userBId: b },
      update: {},
    });
    const matchedProfile = await db.profile.findUnique({ where: { userId: toUserId } });
    return {
      type: "matched",
      matchId: match.id,
      matchedUser: {
        displayName: matchedProfile?.displayName ?? "Пользователь",
        avatarUrl: matchedProfile?.avatarUrl ?? null,
      },
    };
  }

  return { type: "liked" };
}

export async function skipUser(_toUserId: string): Promise<LikeResult> {
  // Could store skips to avoid reshowing; for MVP just return
  return { type: "skipped" };
}
