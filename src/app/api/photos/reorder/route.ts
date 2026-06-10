import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// POST /api/photos/reorder  body: { order: string[] }  (array of photoIds in new order)
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { order } = await req.json() as { order: string[] };
  if (!Array.isArray(order)) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  const userId = session.user.id;

  // Verify all photos belong to user
  const photos = await db.photo.findMany({ where: { userId } });
  const owned = new Set(photos.map((p) => p.id));
  if (!order.every((id) => owned.has(id))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await Promise.all(
    order.map((id, i) => db.photo.update({ where: { id }, data: { order: i } }))
  );

  return NextResponse.json({ ok: true });
}
