import { db } from "@/lib/db";
import { AdminCoinsClient } from "./AdminCoinsClient";

export default async function AdminCoinsPage() {
  // Recent admin transactions
  const recent = await db.coinTransaction.findMany({
    where: { type: "ADMIN" },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      amount: true,
      description: true,
      createdAt: true,
      user: {
        select: {
          profile: { select: { displayName: true, username: true, avatarUrl: true } },
        },
      },
    },
  });

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <h1 className="text-xl font-bold text-white">Начислить монеты</h1>
      <AdminCoinsClient
        recentTransactions={recent.map((t) => ({
          id: t.id,
          amount: t.amount,
          description: t.description,
          createdAt: t.createdAt.toISOString(),
          displayName: t.user.profile?.displayName ?? "—",
          username: t.user.profile?.username ?? "—",
          avatarUrl: t.user.profile?.avatarUrl ?? null,
        }))}
      />
    </div>
  );
}
