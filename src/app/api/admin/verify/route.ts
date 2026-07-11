// GET  /api/admin/verify  — list PENDING verifications
// POST /api/admin/verify  — approve or reject { profileId, action: "approve"|"reject" }
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

async function requireAdmin(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return null;
  if ((session.user as { role?: string }).role !== "ADMIN") return null;
  return session;
}

export async function GET(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const pending = await db.profile.findMany({
    where: { verifyStatus: "PENDING" },
    orderBy: { updatedAt: "asc" },
    select: {
      id: true,
      displayName: true,
      username: true,
      avatarUrl: true,
      verifyPhoto: true,
      updatedAt: true,
      userId: true,
      user: {
        select: { email: true },
      },
    },
  });

  return NextResponse.json({ pending });
}

export async function POST(req: NextRequest) {
  const session = await requireAdmin(req);
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const { profileId, action } = body as { profileId: string; action: "approve" | "reject" };

  if (!profileId || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const profile = await db.profile.findUnique({ where: { id: profileId } });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  if (action === "approve") {
    await db.profile.update({
      where: { id: profileId },
      data: { verifyStatus: "APPROVED", isVerified: true },
    });
    // Notify the user
    await db.notification.create({
      data: {
        userId: profile.userId,
        type: "VERIFIED",
        title: "Аккаунт верифицирован",
        body: "Твой аккаунт прошёл верификацию. На профиле теперь отображается знак ✔ Verified.",
      },
    });
  } else {
    await db.profile.update({
      where: { id: profileId },
      data: { verifyStatus: "REJECTED", isVerified: false, verifyPhoto: null },
    });
    await db.notification.create({
      data: {
        userId: profile.userId,
        type: "SYSTEM",
        title: "Верификация отклонена",
        body: "К сожалению, верификация не прошла. Убедись, что фото хорошо освещено и лицо чётко видно, и попробуй снова.",
      },
    });
  }

  return NextResponse.json({ ok: true });
}
