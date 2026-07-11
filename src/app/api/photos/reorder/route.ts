import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderedIds } = await req.json() as { orderedIds: string[] };
  if (!Array.isArray(orderedIds) || orderedIds.length === 0 || orderedIds.length > 6) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const userId = session.user.id;

  // Verify all photos belong to this user
  const owned = await db.photo.findMany({
    where: { id: { in: orderedIds }, userId },
    select: { id: true },
  });

  if (owned.length !== orderedIds.length) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await db.$transaction(
    orderedIds.map((id, idx) =>
      db.photo.update({ where: { id }, data: { order: idx } })
    )
  );

  return NextResponse.json({ ok: true });
}
