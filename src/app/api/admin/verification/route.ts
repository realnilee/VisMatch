import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// GET /api/admin/verification  — list sessions needing attention
export async function GET() {
  const session = await auth();
  if ((session?.user as { role?: string } | undefined)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sessions = await db.verificationSession.findMany({
    where: { status: { in: ["PENDING", "MANUAL_REVIEW"] } },
    orderBy: { createdAt: "asc" },
    include: {
      user: {
        select: {
          email: true,
          profile: {
            select: {
              displayName: true,
              username: true,
              avatarUrl: true,
              birthDate: true,
              gender: true,
              city: true,
              country: true,
              bio: true,
              verifyStatus: true,
              verificationReason: true,
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ sessions });
}

// POST /api/admin/verification  — approve / reject / block
export async function POST(req: NextRequest) {
  const session = await auth();
  if ((session?.user as { role?: string } | undefined)?.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { sessionId, userId, action, reason } = await req.json() as {
    sessionId?: string;
    userId: string;
    action: "approve" | "reject" | "block";
    reason?: string;
  };

  if (!userId || !action) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  if (action === "approve") {
    if (sessionId) {
      await db.verificationSession.update({
        where: { id: sessionId },
        data: { status: "APPROVED" },
      });
    }
    await db.profile.update({
      where: { userId },
      data: {
        isVerified: true,
        verifyStatus: "APPROVED",
        verifiedAt: new Date(),
        verificationReason: null,
      },
    });
    await db.notification.create({
      data: {
        userId,
        type: "VERIFIED",
        title: "Верификация подтверждена!",
        body: "Администратор подтвердил твою верификацию. На профиле появился значок.",
      },
    }).catch(() => {});
  } else if (action === "reject") {
    if (sessionId) {
      await db.verificationSession.update({
        where: { id: sessionId },
        data: { status: "REJECTED", failureReason: reason },
      });
    }
    await db.profile.update({
      where: { userId },
      data: {
        isVerified: false,
        verifyStatus: "REJECTED",
        verificationReason: reason ?? "Отклонено администратором",
      },
    });
    await db.notification.create({
      data: {
        userId,
        type: "SYSTEM",
        title: "Верификация отклонена",
        body: reason ?? "Твоя верификация была отклонена. Ты можешь попробовать снова в разделе профиля.",
      },
    }).catch(() => {});
  } else if (action === "block") {
    await db.user.update({ where: { id: userId }, data: { isBlocked: true } });
    await db.profile.update({
      where: { userId },
      data: {
        isVerified: false,
        verifyStatus: "REJECTED",
        verificationReason: reason ?? "Аккаунт заблокирован",
      },
    });
  }

  return NextResponse.json({ ok: true });
}
