import { auth } from "@/auth";
import { db } from "@/lib/db";
import { uploadPhoto } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Rate limit: max 20 uploads per minute per user
  const rl = rateLimit(`upload:${session.user.id}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком много загрузок. Подождите." }, { status: 429 });
  }

  const { searchParams } = req.nextUrl;
  const mode = searchParams.get("mode") ?? "append";

  const formData = await req.formData();
  const files = formData.getAll("photos") as File[];

  if (!files.length) {
    return NextResponse.json({ error: "No files" }, { status: 400 });
  }

  // Validate types and size
  for (const file of files) {
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
      return NextResponse.json({ error: `Недопустимый формат: ${file.name}` }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: `Файл слишком большой (макс. 10 МБ): ${file.name}` }, { status: 400 });
    }
  }

  // Upload all files to Supabase Storage
  const urls: string[] = [];
  for (const file of files) {
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadPhoto(session.user.id, buffer, ext);
    urls.push(url);
  }

  if (mode === "onboarding") {
    // Replace all existing photos
    await db.photo.deleteMany({ where: { userId: session.user.id } });
    await db.photo.createMany({
      data: urls.map((url, i) => ({
        userId: session.user.id,
        url,
        isMain: i === 0,
        isApproved: false,
        order: i,
      })),
    });
    await db.profile.update({
      where: { userId: session.user.id },
      data: { avatarUrl: urls[0] },
    });
  } else {
    // Append to existing (max 6 total)
    const existing = await db.photo.findMany({
      where: { userId: session.user.id },
      orderBy: { order: "asc" },
    });
    const remaining = Math.max(0, 6 - existing.length);
    const toAdd = urls.slice(0, remaining);
    if (toAdd.length === 0) {
      return NextResponse.json({ error: "Максимум 6 фото" }, { status: 400 });
    }
    const nextOrder = existing.length;
    await db.photo.createMany({
      data: toAdd.map((url, i) => ({
        userId: session.user.id,
        url,
        isMain: existing.length === 0 && i === 0,
        isApproved: false,
        order: nextOrder + i,
      })),
    });
    if (!existing.some((p) => p.isMain)) {
      await db.profile.update({
        where: { userId: session.user.id },
        data: { avatarUrl: toAdd[0] },
      });
    }
  }

  return NextResponse.json({ urls });
}
