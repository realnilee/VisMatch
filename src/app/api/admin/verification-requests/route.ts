import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user) return null;
  if ((session.user as { role?: string }).role !== "ADMIN") return null;
  return session.user.id;
}

// GET — list all pending (or all) verification requests
export async function GET(request: NextRequest) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? "PENDING";

  const requests = await db.verificationRequest.findMany({
    where: status === "ALL" ? undefined : { status },
    orderBy: { createdAt: "asc" },
    include: {
      user: {
        select: {
          id: true,
          profile: {
            select: {
              displayName: true,
              avatarUrl: true,
              birthDate: true,
              isVerified: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ requests });
}

// POST — approve or reject a request
export async function POST(request: NextRequest) {
  const adminId = await requireAdmin();
  if (!adminId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json() as { id: string; action: "APPROVE" | "REJECT"; note?: string };
  const { id, action, note } = body;

  if (!id || !action) return NextResponse.json({ error: "Missing id or action" }, { status: 400 });

  const vr = await db.verificationRequest.findUnique({
    where: { id },
    select: { userId: true, status: true },
  });
  if (!vr) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "APPROVE") {
    await db.$transaction([
      db.verificationRequest.update({
        where: { id },
        data: { status: "APPROVED", note: note ?? null },
      }),
      db.profile.update({
        where: { userId: vr.userId },
        data: {
          isVerified: true,
          verifyStatus: "APPROVED",
          verifiedAt: new Date(),
        },
      }),
      db.notification.create({
        data: {
          userId: vr.userId,
          type: "VERIFIED",
          title: "Аккаунт подтверждён",
          body: "Твой профиль прошёл верификацию — теперь у тебя есть галочка Verified.",
        },
      }),
    ]);
  } else {
    await db.$transaction([
      db.verificationRequest.update({
        where: { id },
        data: { status: "REJECTED", note: note ?? null },
      }),
      db.notification.create({
        data: {
          userId: vr.userId,
          type: "SYSTEM",
          title: "Верификация отклонена",
          body: note ? `Причина: ${note}` : "Заявка на верификацию отклонена. Можешь попробовать снова.",
        },
      }),
    ]);
  }

  // Audit log
  await db.adminAuditLog.create({
    data: {
      adminId,
      targetId: vr.userId,
      action: action === "APPROVE" ? "VERIFY_APPROVE" : "VERIFY_REJECT",
      details: note ?? null,
    },
  }).catch(() => {});

  return NextResponse.json({ success: true });
}
