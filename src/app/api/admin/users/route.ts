import { auth } from "@/auth";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/admin-auth";
import { NextRequest, NextResponse } from "next/server";

// GET /api/admin/users?search=&plan=&blocked=&page=
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = req.nextUrl;
  const search = searchParams.get("search") ?? "";
  const plan = searchParams.get("plan") ?? "";
  const blocked = searchParams.get("blocked");
  const page = parseInt(searchParams.get("page") ?? "1");
  const pageSize = 20;

  const baseWhere = {
    ...(search ? {
      OR: [
        { email: { contains: search, mode: "insensitive" as const } },
        { profile: { displayName: { contains: search, mode: "insensitive" as const } } },
        { profile: { username: { contains: search, mode: "insensitive" as const } } },
      ],
    } : {}),
    ...(blocked !== null && blocked !== "" ? { isBlocked: blocked === "true" } : {}),
  };

  // Parallel — findMany and count hit the DB simultaneously
  const [users, total] = await Promise.all([
    db.user.findMany({
      where: {
        ...baseWhere,
        ...(plan ? { subscription: { plan: plan as "FREE" | "LITE" | "PLUS" | "VIP", isActive: true } } : {}),
      },
      select: {
        id: true, email: true, role: true, isBlocked: true, createdAt: true,
        profile: { select: { displayName: true, username: true, avatarUrl: true, isOnline: true } },
        subscription: { select: { plan: true, isActive: true, endDate: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.user.count({ where: baseWhere }),
  ]);

  return NextResponse.json({ users, total, page, pageSize });
}

// POST /api/admin/users — admin actions
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const adminId = session!.user!.id as string;

  const { action, userId } = await req.json();

  if (!userId || !action) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  async function auditLog(act: string, details?: string) {
    await db.adminAuditLog.create({
      data: { adminId, targetId: userId, action: act, details },
    });
  }

  async function adjustTrustScore(delta: number) {
    await db.profile.updateMany({
      where: { userId },
      data: { trustScore: { increment: delta } },
    });
    await db.notification.create({
      data: {
        userId,
        type: "TRUST_SCORE_CHANGED",
        title: delta < 0 ? "Рейтинг доверия снижен" : "Рейтинг доверия повышен",
        body: `Ваш рейтинг доверия изменён на ${delta > 0 ? "+" : ""}${delta}.`,
        fromUserId: adminId,
      },
    });
  }

  switch (action) {
    case "block":
      await db.user.update({ where: { id: userId }, data: { isBlocked: true } });
      await db.notification.create({
        data: { userId, type: "PROFILE_BLOCKED", title: "Аккаунт заблокирован", body: "Ваш аккаунт был заблокирован администрацией." },
      });
      await auditLog("block_user");
      await adjustTrustScore(-50);
      break;

    case "unblock":
      await db.user.update({ where: { id: userId }, data: { isBlocked: false } });
      await db.notification.create({
        data: { userId, type: "PROFILE_UNBLOCKED", title: "Аккаунт разблокирован", body: "Ваш аккаунт был разблокирован." },
      });
      await auditLog("unblock_user");
      break;

    case "delete":
      await db.user.delete({ where: { id: userId } });
      await auditLog("delete_user");
      break;

    case "grant_plus": {
      const end = new Date(); end.setFullYear(end.getFullYear() + 1);
      await db.subscription.upsert({
        where: { userId },
        update: { plan: "PLUS", isActive: true, startDate: new Date(), endDate: end },
        create: { userId, plan: "PLUS", isActive: true, startDate: new Date(), endDate: end },
      });
      await db.notification.create({
        data: { userId, type: "PREMIUM_GRANTED", title: "Подписка PLUS активирована", body: "Вам выдана подписка PLUS на 1 год." },
      });
      await auditLog("grant_plan", "PLUS");
      break;
    }

    case "grant_vip": {
      const end = new Date(); end.setFullYear(end.getFullYear() + 1);
      await db.subscription.upsert({
        where: { userId },
        update: { plan: "VIP", isActive: true, startDate: new Date(), endDate: end },
        create: { userId, plan: "VIP", isActive: true, startDate: new Date(), endDate: end },
      });
      await db.notification.create({
        data: { userId, type: "VIP_GRANTED", title: "Подписка VIP активирована", body: "Вам выдана подписка VIP на 1 год." },
      });
      await auditLog("grant_plan", "VIP");
      break;
    }

    case "revoke_sub":
      await db.subscription.updateMany({
        where: { userId },
        data: { plan: "FREE", isActive: false },
      });
      await auditLog("revoke_sub");
      break;

    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
