import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isAdmin(session: any) {
  return session?.user?.role === "ADMIN";
}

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

  const users = await db.user.findMany({
    where: {
      ...(search ? {
        OR: [
          { email: { contains: search, mode: "insensitive" } },
          { profile: { displayName: { contains: search, mode: "insensitive" } } },
          { profile: { username: { contains: search, mode: "insensitive" } } },
        ],
      } : {}),
      ...(blocked !== null && blocked !== "" ? { isBlocked: blocked === "true" } : {}),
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
  });

  const total = await db.user.count({
    where: {
      ...(search ? {
        OR: [
          { email: { contains: search, mode: "insensitive" } },
          { profile: { displayName: { contains: search, mode: "insensitive" } } },
          { profile: { username: { contains: search, mode: "insensitive" } } },
        ],
      } : {}),
      ...(blocked !== null && blocked !== "" ? { isBlocked: blocked === "true" } : {}),
    },
  });

  return NextResponse.json({ users, total, page, pageSize });
}

// POST /api/admin/users — admin actions
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { action, userId } = await req.json();

  if (!userId || !action) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  switch (action) {
    case "block":
      await db.user.update({ where: { id: userId }, data: { isBlocked: true } });
      await db.notification.create({
        data: { userId, type: "PROFILE_BLOCKED", title: "Аккаунт заблокирован", body: "Ваш аккаунт был заблокирован администрацией." },
      });
      break;

    case "unblock":
      await db.user.update({ where: { id: userId }, data: { isBlocked: false } });
      await db.notification.create({
        data: { userId, type: "PROFILE_UNBLOCKED", title: "Аккаунт разблокирован", body: "Ваш аккаунт был разблокирован." },
      });
      break;

    case "delete":
      await db.user.delete({ where: { id: userId } });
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
      break;
    }

    case "revoke_sub":
      await db.subscription.updateMany({
        where: { userId },
        data: { plan: "FREE", isActive: false },
      });
      break;

    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
