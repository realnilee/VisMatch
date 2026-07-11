import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
  if (user?.role !== "ADMIN") return null;
  return session.user.id;
}

// GET /api/admin/reports?status=OPEN&page=1
export async function GET(req: NextRequest) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? undefined;
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = 25;

  const where = status ? { status: status as "OPEN" | "IN_REVIEW" | "RESOLVED" | "REJECTED" } : {};

  const [reports, total] = await Promise.all([
    db.report.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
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
            profile: { select: { displayName: true, avatarUrl: true, username: true } },
          },
        },
        target: {
          select: {
            id: true,
            isBlocked: true,
            profile: { select: { displayName: true, avatarUrl: true, username: true, trustScore: true } },
          },
        },
      },
    }),
    db.report.count({ where }),
  ]);

  return NextResponse.json({ reports, total, pages: Math.ceil(total / limit) });
}

// PATCH /api/admin/reports — update status
export async function PATCH(req: NextRequest) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { reportId, status } = body as { reportId?: string; status?: string };
  if (!reportId || !["IN_REVIEW", "RESOLVED", "REJECTED"].includes(status ?? "")) {
    return NextResponse.json({ error: "Invalid params" }, { status: 400 });
  }

  const report = await db.report.findUnique({
    where: { id: reportId },
    select: { id: true, targetUserId: true, reporterId: true, status: true },
  });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  const updatedReport = await db.report.update({
    where: { id: reportId },
    data: {
      status: status as "IN_REVIEW" | "RESOLVED" | "REJECTED",
      resolvedById: status === "IN_REVIEW" ? undefined : adminId,
      resolvedAt: status === "IN_REVIEW" ? undefined : new Date(),
    },
  });

  // AdminAuditLog
  await db.adminAuditLog.create({
    data: {
      adminId,
      targetId: report.targetUserId,
      action: "resolve_report",
      details: `Report ${reportId} → ${status}`,
    },
  });

  // Notify reporter on final resolution
  if (status === "RESOLVED" || status === "REJECTED") {
    const label = status === "RESOLVED" ? "принята" : "отклонена";
    await db.notification.create({
      data: {
        userId: report.reporterId,
        type: "REPORT_RESOLVED",
        title: `Жалоба ${label}`,
        body:
          status === "RESOLVED"
            ? "Ваша жалоба была рассмотрена и меры приняты."
            : "Ваша жалоба была рассмотрена, но нарушений не обнаружено.",
        fromUserId: adminId,
      },
    });
  }

  return NextResponse.json({ ok: true, report: updatedReport });
}
