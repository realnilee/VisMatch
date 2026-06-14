import { db } from "@/lib/db";
import { AdminLogsClient } from "./AdminLogsClient";

export default async function AdminLogsPage() {
  const logs = await db.errorLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true, message: true, route: true, statusCode: true, createdAt: true, stack: true,
      user: { select: { email: true, profile: { select: { username: true } } } },
    },
  });
  const total = await db.errorLog.count();
  return <AdminLogsClient initialLogs={logs} total={total} />;
}
