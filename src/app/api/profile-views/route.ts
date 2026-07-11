import { auth } from "@/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";
import { resolvePlan } from "@/lib/profile-utils";

const VIEW_LIMITS: Record<string, number> = {
  FREE:  0,
  LITE:  5,  // legacy — maps to PLUS via resolvePlan
  PLUS:  30,
  VIP:   9999,
};

// GET /api/profile-views — who viewed my profile
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ views: [], count: 0, locked: true }, { status: 401 });
  const userId = session.user.id;

  const sub = await db.subscription.findUnique({
    where: { userId },
    select: { plan: true, isActive: true, endDate: true },
  });
  const plan = resolvePlan(sub ?? null);
  const limit = VIEW_LIMITS[plan] ?? 0;

  const total = await db.profileView.count({ where: { viewedId: userId } });

  if (limit === 0) {
    return NextResponse.json({ views: [], count: total, plan, locked: true });
  }

  const views = await db.profileView.findMany({
    where: { viewedId: userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      createdAt: true,
      viewer: {
        select: {
          id: true,
          profile: {
            select: { displayName: true, avatarUrl: true, city: true, isVerified: true },
          },
        },
      },
    },
  });

  return NextResponse.json({ views, count: total, plan, locked: false });
}

// POST /api/profile-views — record a profile view
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ ok: false });

  const viewerId = session.user.id;

  // 60/min per user — prevents spamming view notifications
  const rl = await rateLimit(`profile-views:${viewerId}`, 60, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false }, { status: 429 });
  const { viewedId } = await req.json().catch(() => ({ viewedId: null }));

  if (!viewedId || viewedId === viewerId) return NextResponse.json({ ok: false });

  // Check viewer's plan — VIP HIDE_PROFILE users don't leave view traces
  const viewerSub = await db.subscription.findUnique({
    where: { userId: viewerId },
    select: { plan: true, isActive: true, endDate: true },
  });
  const viewerPlan = resolvePlan(viewerSub ?? null);

  // VIP with HIDE_PROFILE enabled: anonymous view — don't record
  // (HIDE_PROFILE flag available to VIP; future toggle via profile settings)
  if (viewerPlan === "VIP") {
    // TODO: check profile.hideViews setting when added
    // For now: VIP users still leave traces (opt-out coming in Sprint 8)
  }

  await db.profileView.upsert({
    where: { viewerId_viewedId: { viewerId, viewedId } },
    create: { viewerId, viewedId },
    update: { createdAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
