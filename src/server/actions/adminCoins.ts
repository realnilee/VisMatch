"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { pusherServer, userChannel, balanceUpdatedEvent } from "@/lib/pusher-server";

type Input = {
  username: string;
  amount: number;
  description?: string;
};

type Result =
  | { ok: true; displayName: string; avatarUrl: string | null; newBalance: number; transaction: { id: string; amount: number; description: string | null } }
  | { ok: false; error: string };

export async function adminAddCoins(input: Input): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Нет авторизации" };
  if ((session.user as { role?: string }).role !== "ADMIN") return { ok: false, error: "Нет прав" };

  if (!input.username || input.amount <= 0 || input.amount > 999_999) {
    return { ok: false, error: "Некорректные данные" };
  }

  // Find user by username
  const profile = await db.profile.findUnique({
    where: { username: input.username },
    select: {
      userId: true,
      displayName: true,
      avatarUrl: true,
    },
  });
  if (!profile) return { ok: false, error: `Пользователь @${input.username} не найден` };

  const { userId } = profile;

  // Upsert balance record
  const balanceRecord = await db.coinBalance.upsert({
    where: { userId },
    create: { userId, balance: 0 },
    update: {},
  });

  // Atomic: create transaction + increment balance
  const [tx, updated] = await db.$transaction([
    db.coinTransaction.create({
      data: {
        userId,
        balanceId: balanceRecord.id,
        amount: input.amount,
        type: "ADMIN",
        description: input.description ?? null,
      },
      select: { id: true, amount: true, description: true },
    }),
    db.coinBalance.update({
      where: { userId },
      data: { balance: { increment: input.amount } },
      select: { balance: true },
    }),
  ]);

  // Realtime: notify user's header balance
  await pusherServer
    .trigger(userChannel(userId), balanceUpdatedEvent, { balance: updated.balance })
    .catch(() => {});

  return {
    ok: true,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    newBalance: updated.balance,
    transaction: tx,
  };
}
