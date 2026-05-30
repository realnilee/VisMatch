import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = req.nextUrl;
  // mode=onboarding → replace all photos; mode=append (default) → add to existing
  const mode = searchParams.get("mode") ?? "append";

  const formData = await req.formData();
  const files = formData.getAll("photos") as File[];

  if (!files.length) {
    return NextResponse.json({ error: "No files" }, { status: 400 });
  }

  // Validate file types and size
  for (const file of files) {
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
      return NextResponse.json({ error: `Недопустимый формат: ${file.name}` }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: `Файл слишком большой (макс. 10 МБ): ${file.name}` }, { status: 400 });
    }
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });

  const urls: string[] = [];

  for (const file of files) {
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
    const filename = `${session.user.id}-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const filePath = path.join(uploadDir, filename);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);
    urls.push(`/uploads/${filename}`);
  }

  if (mode === "onboarding") {
    // Onboarding: replace all existing photos with new ones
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
    // Set avatar to first photo
    await db.profile.update({
      where: { userId: session.user.id },
      data: { avatarUrl: urls[0] },
    });
  } else {
    // Profile: append to existing photos (up to 6 total)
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
    // Set avatar if none exists
    if (!existing.some((p) => p.isMain)) {
      await db.profile.update({
        where: { userId: session.user.id },
        data: { avatarUrl: toAdd[0] },
      });
    }
  }

  return NextResponse.json({ urls });
}
