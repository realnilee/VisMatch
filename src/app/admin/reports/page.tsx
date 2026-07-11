import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { Flag } from "lucide-react";
import { ReportsClient } from "./ReportsClient";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });
  if (user?.role !== "ADMIN") redirect("/");

  const [reports, total] = await Promise.all([
    db.report.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      take: 25,
      select: {
        id: true,
        reason: true,
        comment: true,
        status: true,
        createdAt: true,
        resolvedAt: true,
        resolvedById: true,
        reporter: {
          select: {
            id: true,
            profile: { select: { displayName: true, username: true, avatarUrl: true } },
          },
        },
        target: {
          select: {
            id: true,
            isBlocked: true,
            profile: { select: { displayName: true, username: true, avatarUrl: true, trustScore: true } },
          },
        },
      },
    }),
    db.report.count({ where: { status: "OPEN" } }),
  ]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.3)" }}
        >
          <Flag size={18} className="text-fuchsia-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Жалобы</h1>
          <p className="text-gray-500 text-sm">
            {total} открыт{total === 1 ? "а" : total > 1 && total < 5 ? "ы" : "о"}
          </p>
        </div>
      </div>

      <ReportsClient
        initialReports={reports.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
          resolvedAt: r.resolvedAt?.toISOString() ?? null,
        }))}
        initialTotal={total}
        initialPages={Math.ceil(total / 25)}
        initialStatus="OPEN"
      />
    </div>
  );
}
