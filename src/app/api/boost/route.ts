import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { resolvePlan } from "@/lib/profile-utils";
import { canUseBoost } from "@/lib/plans";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  const [sub, lastBoost] = await Promise.all([
    db.subscription.findUnique({ where: { userId }, select: { plan: true, isActive: true, endDate: true, isLifetime: true } }),
    db.boostUsage.findFirst({ where: { userId }, orderBy: { usedAt: "desc" }, select: { usedAt: true } }),
  ]);

  const plan = resolvePlan(sub ?? null);
  const lastBoostAt = lastBoost?.usedAt ?? null;

  if (!canUseBoost(plan, lastBoostAt)) {
    if (plan === "FREE") {
      return NextResponse.json({ error: "Boost доступен на тарифе Plus и выше", code: "plan_required" }, { status: 403 });
    }
    const cooldownMs = plan === "VIP" ? 8 * 3600_000 : 24 * 3600_000;
    const nextAvailableAt = new Date((lastBoostAt?.getTime() ?? 0) + cooldownMs);
    return NextResponse.json({
      error: "Boost ещё не доступен",
      code: "cooldown",
      nextAvailableAt: nextAvailableAt.toISOString(),
    }, { status: 429 });
  }

  // Record boost usage
  await db.boostUsage.create({ data: { userId } });

  // Boost: set feed priority boost flag or just return success for now
  // Future: set profile.boostedUntil = now + 30min
  return NextResponse.json({ success: true, plan });
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  const [sub, lastBoost] = await Promise.all([
    db.subscription.findUnique({ where: { userId }, select: { plan: true, isActive: true, endDate: true, isLifetime: true } }),
    db.boostUsage.findFirst({ where: { userId }, orderBy: { usedAt: "desc" }, select: { usedAt: true } }),
  ]);

  const plan = resolvePlan(sub ?? null);
  const lastBoostAt = lastBoost?.usedAt ?? null;
  const available = canUseBoost(plan, lastBoostAt);

  return NextResponse.json({ available, plan, lastBoostAt: lastBoostAt?.toISOString() ?? null });
}
