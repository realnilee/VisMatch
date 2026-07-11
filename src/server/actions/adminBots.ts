"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  if ((session.user as { role?: string }).role !== "ADMIN") return null;
  return session.user.id;
}

export async function toggleBotStatus(userId: string, isBot: boolean) {
  const adminId = await requireAdmin();
  if (!adminId) return { ok: false, error: "Нет прав" };

  await db.user.update({ where: { id: userId }, data: { isBot } });
  return { ok: true };
}

export async function searchUsers(query: string) {
  const adminId = await requireAdmin();
  if (!adminId) return { ok: false as const, error: "Нет прав", users: [] };

  const users = await db.user.findMany({
    where: {
      OR: [
        { profile: { username: { contains: query, mode: "insensitive" } } },
        { profile: { displayName: { contains: query, mode: "insensitive" } } },
      ],
    },
    select: {
      id: true,
      email: true,
      isBot: true,
      profile: { select: { displayName: true, username: true, gender: true, avatarUrl: true, city: true } },
    },
    take: 8,
  });

  return { ok: true as const, users };
}

export async function markAllBulkAsBots() {
  const adminId = await requireAdmin();
  if (!adminId) return { ok: false, error: "Нет прав" };

  const result = await db.user.updateMany({
    where: { email: { endsWith: "@bulk.vm" }, isBot: false },
    data: { isBot: true },
  });

  return { ok: true, count: result.count };
}
