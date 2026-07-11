import { db } from "@/lib/db";
import type { Plan } from "@/lib/plans";

export type DailyUsageData = {
  likes: number;
  superLikes: number;
};

export type LimitKey = "likes" | "superLikes";

export const DAILY_LIMITS: Record<Plan, Record<LimitKey, number>> = {
  FREE: { likes: 20,       superLikes: 0  },
  PLUS: { likes: 50,       superLikes: 2  },
  VIP:  { likes: Infinity, superLikes: 10 },
};

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD UTC
}

export async function getFeatureUsage(userId: string): Promise<DailyUsageData> {
  const date = todayKey();
  const row = await db.dailyUsage.findUnique({
    where: { userId_date: { userId, date } },
    select: { likesCount: true, superLikesCount: true },
  });
  return { likes: row?.likesCount ?? 0, superLikes: row?.superLikesCount ?? 0 };
}

export async function canDoLike(userId: string, plan: Plan): Promise<boolean> {
  const limit = DAILY_LIMITS[plan].likes;
  if (!isFinite(limit)) return true;
  const usage = await getFeatureUsage(userId);
  return usage.likes < limit;
}

export async function canDoSuperLike(userId: string, plan: Plan): Promise<boolean> {
  const limit = DAILY_LIMITS[plan].superLikes;
  if (limit === 0) return false;
  if (!isFinite(limit)) return true;
  const usage = await getFeatureUsage(userId);
  return usage.superLikes < limit;
}

export async function incrementLike(userId: string): Promise<void> {
  const date = todayKey();
  await db.dailyUsage.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, likesCount: 1, superLikesCount: 0 },
    update: { likesCount: { increment: 1 } },
  });
}

export async function incrementSuperLike(userId: string): Promise<void> {
  const date = todayKey();
  await db.dailyUsage.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, likesCount: 0, superLikesCount: 1 },
    update: { superLikesCount: { increment: 1 } },
  });
}

export function remainingLikes(plan: Plan, used: number): number | null {
  const limit = DAILY_LIMITS[plan].likes;
  if (!isFinite(limit)) return null; // unlimited
  return Math.max(0, limit - used);
}

export function remainingSuperLikes(plan: Plan, used: number): number | null {
  const limit = DAILY_LIMITS[plan].superLikes;
  if (!isFinite(limit)) return null;
  return Math.max(0, limit - used);
}
