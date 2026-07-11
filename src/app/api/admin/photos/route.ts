import { auth } from "@/auth";
import { db } from "@/lib/db";
import { deletePhotos } from "@/lib/storage";
import { isAdmin } from "@/lib/admin-auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const page = parseInt(req.nextUrl.searchParams.get("page") ?? "1");
  const pageSize = 24;

  const photos = await db.photo.findMany({
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true, url: true, isMain: true, createdAt: true,
      user: { select: { id: true, email: true, profile: { select: { displayName: true, username: true } } } },
    },
  });

  const total = await db.photo.count();
  return NextResponse.json({ photos, total, page, pageSize });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const adminId = session!.user!.id as string;

  const { photoId, blockUser } = await req.json();
  if (!photoId) return NextResponse.json({ error: "Missing photoId" }, { status: 400 });

  const photo = await db.photo.findUnique({ where: { id: photoId }, select: { url: true, userId: true } });
  if (!photo) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await deletePhotos([photo.url]);
  await db.photo.delete({ where: { id: photoId } });

  await db.notification.create({
    data: {
      userId: photo.userId,
      type: "PHOTO_REMOVED",
      title: "Фото удалено",
      body: "Одно из ваших фото было удалено модератором за нарушение правил.",
    },
  });

  // Adjust trust score for photo removal
  await db.profile.updateMany({
    where: { userId: photo.userId },
    data: { trustScore: { decrement: 20 } },
  });

  await db.adminAuditLog.create({
    data: { adminId, targetId: photo.userId, action: "delete_photo", details: photoId },
  });

  if (blockUser) {
    await db.user.update({ where: { id: photo.userId }, data: { isBlocked: true } });
    await db.notification.create({
      data: {
        userId: photo.userId,
        type: "PROFILE_BLOCKED",
        title: "Аккаунт заблокирован",
        body: "Ваш аккаунт заблокирован за нарушение правил сообщества.",
      },
    });
    await db.adminAuditLog.create({
      data: { adminId, targetId: photo.userId, action: "block_user", details: "auto-blocked with photo deletion" },
    });
    await db.profile.updateMany({
      where: { userId: photo.userId },
      data: { trustScore: { decrement: 50 } },
    });
  }

  return NextResponse.json({ ok: true });
}
