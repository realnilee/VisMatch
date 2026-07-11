import { auth } from "@/auth";
import { db } from "@/lib/db";
import { uploadPhoto } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";
import { compareFace, VERIFICATION_ENABLED } from "@/lib/verification";
import { moderatePhotoBuffer } from "@/lib/photo-moderation";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Rate limit: max 20 uploads per minute per user
  const rl = await rateLimit(`upload:${session.user.id}`, 20, 60_000);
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

  // Validate types, size, and magic bytes
  for (const file of files) {
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
      return NextResponse.json({ error: `Недопустимый формат: ${file.name}` }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: `Файл слишком большой (макс. 10 МБ): ${file.name}` }, { status: 400 });
    }
    // Magic byte check — read first 12 bytes to verify real image type
    const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const isJpeg = header[0] === 0xFF && header[1] === 0xD8 && header[2] === 0xFF;
    const isPng  = header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4E && header[3] === 0x47;
    const isWebp = header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50;
    if (!isJpeg && !isPng && !isWebp) {
      return NextResponse.json({ error: `Файл не является изображением: ${file.name}` }, { status: 400 });
    }
  }

  // Upload all files to Supabase Storage + run photo moderation
  const uploadResults: Array<{ url: string; moderationStatus: string; moderationReason: string | null }> = [];
  for (const file of files) {
    const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadPhoto(session.user.id, buffer, ext);
    // Run moderation on the buffer (before URL propagates widely)
    const modResult = await moderatePhotoBuffer(buffer, file.type || "image/jpeg");
    uploadResults.push({ url, moderationStatus: modResult.status, moderationReason: modResult.reason ?? null });
  }
  const urls = uploadResults.map((r) => r.url);

  if (mode === "onboarding") {
    // Replace all existing photos
    await db.photo.deleteMany({ where: { userId: session.user.id } });
    await db.photo.createMany({
      data: uploadResults.map(({ url, moderationStatus, moderationReason }, i) => ({
        userId: session.user.id,
        url,
        isMain: i === 0,
        isApproved: moderationStatus === "APPROVED",
        order: i,
        moderationStatus,
        moderationReason,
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
    const toAddResults = uploadResults.slice(0, remaining);
    await db.photo.createMany({
      data: toAddResults.map(({ url, moderationStatus, moderationReason }, i) => ({
        userId: session.user.id,
        url,
        isMain: existing.length === 0 && i === 0,
        isApproved: moderationStatus === "APPROVED",
        order: nextOrder + i,
        moderationStatus,
        moderationReason,
      })),
    });
    if (!existing.some((p) => p.isMain)) {
      await db.profile.update({
        where: { userId: session.user.id },
        data: { avatarUrl: toAddResults[0]?.url },
      });
    }

    // Adding new photos: run face match against verified selfie, or flag for review
    const prof = await db.profile.findUnique({
      where: { userId: session.user.id },
      select: { isVerified: true },
    });
    if (prof?.isVerified && VERIFICATION_ENABLED && toAddResults.length > 0) {
      // Face-match the first new photo against the verified selfie (fire-and-forget)
      try {
        const firstBuffer = Buffer.from(await files[0].arrayBuffer());
        await compareFace(session.user.id, firstBuffer);
      } catch { /* non-fatal */ }
    } else if (prof?.isVerified) {
      await db.profile.update({
        where: { userId: session.user.id },
        data: { isVerified: false, verifyStatus: "PENDING_REVIEW" },
      });
    }
  }

  return NextResponse.json({ urls });
}
