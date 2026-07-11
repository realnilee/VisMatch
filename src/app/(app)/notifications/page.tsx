import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { NotificationsClient } from "./NotificationsClient";

export default async function NotificationsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [notifications, totalUnread] = await Promise.all([
    db.notification.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        type: true,
        title: true,
        body: true,
        isRead: true,
        link: true,
        fromUserId: true,
        createdAt: true,
      },
    }),
    db.notification.count({ where: { userId: session.user.id, isRead: false } }),
  ]);

  // Fire-and-forget: mark all as read without blocking the page render.
  // This way the user always sees the notifications even if the DB write fails.
  if (totalUnread > 0) {
    db.notification.updateMany({
      where: { userId: session.user.id, isRead: false },
      data: { isRead: true },
    }).catch(() => {});
  }

  return (
    <NotificationsClient
      initialNotifications={notifications.map((n) => ({
        ...n,
        createdAt: n.createdAt.toISOString(),
      }))}
      userId={session.user.id}
    />
  );
}
