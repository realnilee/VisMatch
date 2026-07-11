import { auth } from "@/auth";
import { db } from "@/lib/db";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

const VALID_REASONS = [
  "fake_profile",
  "underage",
  "spam",
  "harassment",
  "scam",
  "inappropriate_photo",
  "other",
] as const;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ip = getClientIp(req);
  const rl = await rateLimit(`reports:${ip}`, 10, 60 * 60_000); // 10/hr per IP
  if (!rl.ok) return NextResponse.json({ error: "Слишком много жалоб" }, { status: 429 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { targetUserId, reason, comment } = body as {
    targetUserId?: string;
    reason?: string;
    comment?: string;
  };

  if (!targetUserId || typeof targetUserId !== "string") {
    return NextResponse.json({ error: "targetUserId required" }, { status: 400 });
  }

  if (!reason || !VALID_REASONS.includes(reason as (typeof VALID_REASONS)[number])) {
    return NextResponse.json({ error: "Invalid reason" }, { status: 400 });
  }

  if (targetUserId === session.user.id) {
    return NextResponse.json({ error: "Cannot report yourself" }, { status: 400 });
  }

  // Verify target user exists
  const target = await db.user.findUnique({ where: { id: targetUserId }, select: { id: true } });
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  // Rate-limit: prevent spam — one open report per reporter+target
  const existing = await db.report.findFirst({
    where: {
      reporterId: session.user.id,
      targetUserId,
      status: { in: ["OPEN", "IN_REVIEW"] },
    },
    select: { id: true },
  });

  if (existing) {
    return NextResponse.json({ error: "Вы уже подали жалобу на этого пользователя" }, { status: 409 });
  }

  const sanitizedComment =
    typeof comment === "string" ? comment.trim().slice(0, 500) || null : null;

  const report = await db.report.create({
    data: {
      reporterId: session.user.id,
      targetUserId,
      reason,
      comment: sanitizedComment,
    },
    select: { id: true },
  });

  return NextResponse.json({ ok: true, reportId: report.id }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = 20;

  const reports = await db.report.findMany({
    where: { reporterId: session.user.id },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * limit,
    take: limit,
    select: {
      id: true,
      reason: true,
      status: true,
      createdAt: true,
      target: {
        select: {
          profile: { select: { displayName: true, avatarUrl: true } },
        },
      },
    },
  });

  return NextResponse.json({ reports });
}
