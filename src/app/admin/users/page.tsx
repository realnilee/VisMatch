import { db } from "@/lib/db";
import { AdminUsersClient } from "./AdminUsersClient";

export default async function AdminUsersPage() {
  const users = await db.user.findMany({
    select: {
      id: true, email: true, role: true, isBlocked: true, createdAt: true,
      profile: { select: { displayName: true, username: true, avatarUrl: true, isOnline: true } },
      subscription: { select: { plan: true, isActive: true, endDate: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const total = await db.user.count();

  return <AdminUsersClient initialUsers={users} total={total} />;
}
