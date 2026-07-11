import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

type Params = Promise<{ userId: string }>;

export async function POST(_req: NextRequest, { params }: { params: Params }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { userId: targetId } = await params;

  if (targetId === session.user.id) {
    return NextResponse.json({ error: "Cannot block yourself" }, { status: 400 });
  }

  const target = await db.user.findUnique({ where: { id: targetId }, select: { id: true } });
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  await db.blockedUser.upsert({
    where: { blockerId_blockedId: { blockerId: session.user.id, blockedId: targetId } },
    create: { blockerId: session.user.id, blockedId: targetId },
    update: {},
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Params }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { userId: targetId } = await params;

  await db.blockedUser.deleteMany({
    where: { blockerId: session.user.id, blockedId: targetId },
  });

  return NextResponse.json({ ok: true });
}

export async function GET(_req: NextRequest, { params }: { params: Params }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { userId: targetId } = await params;

  const block = await db.blockedUser.findUnique({
    where: { blockerId_blockedId: { blockerId: session.user.id, blockedId: targetId } },
    select: { blockerId: true },
  });

  return NextResponse.json({ isBlocked: !!block });
}
