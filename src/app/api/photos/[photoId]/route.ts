import { auth } from "@/auth";
import { db } from "@/lib/db";
import { deletePhotos } from "@/lib/storage";
import { NextRequest, NextResponse } from "next/server";

// DELETE /api/photos/:photoId
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ photoId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { photoId } = await params;
  const userId = session.user.id;

  const photo = await db.photo.findUnique({ where: { id: photoId } });
  if (!photo || photo.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Count remaining photos before delete
  const total = await db.photo.count({ where: { userId } });
  if (total <= 1) {
    return NextResponse.json({ error: "Нельзя удалить последнее фото" }, { status: 400 });
  }

  // Deleting a photo invalidates a previously approved verification
  const profBefore = await db.profile.findUnique({
    where: { userId },
    select: { isVerified: true },
  });

  await db.photo.delete({ where: { id: photoId } });
  await deletePhotos([photo.url]).catch(() => {});

  if (profBefore?.isVerified) {
    await db.profile.update({
      where: { userId },
      data: { isVerified: false, verifyStatus: "PENDING_REVIEW" },
    });
  }

  // If deleted was main — promote lowest-order remaining to main
  if (photo.isMain) {
    const next = await db.photo.findFirst({ where: { userId }, orderBy: { order: "asc" } });
    if (next) {
      await db.photo.update({ where: { id: next.id }, data: { isMain: true } });
      await db.profile.update({ where: { userId }, data: { avatarUrl: next.url } });
    }
  }

  // Re-number order to close gaps
  const remaining = await db.photo.findMany({ where: { userId }, orderBy: { order: "asc" } });
  await Promise.all(
    remaining.map((p, i) => db.photo.update({ where: { id: p.id }, data: { order: i } }))
  );

  return NextResponse.json({ ok: true });
}

// PATCH /api/photos/:photoId  — set as avatar (isMain)
export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ photoId: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { photoId } = await params;
  const userId = session.user.id;

  const photo = await db.photo.findUnique({ where: { id: photoId } });
  if (!photo || photo.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Clear existing main, set new
  await db.photo.updateMany({ where: { userId, isMain: true }, data: { isMain: false } });
  await db.photo.update({ where: { id: photoId }, data: { isMain: true } });
  await db.profile.update({ where: { userId }, data: { avatarUrl: photo.url } });

  return NextResponse.json({ ok: true });
}
