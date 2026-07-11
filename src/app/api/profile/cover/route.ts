import { auth } from "@/auth";
import { db } from "@/lib/db";
import { uploadPhoto, deletePhotos } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

// POST /api/profile/cover — upload a new cover image
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = await rateLimit(`cover:${session.user.id}`, 5, 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Слишком часто" }, { status: 429 });

  const formData = await req.formData();
  const file = formData.get("cover") as File | null;
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  if (!["jpg", "jpeg", "png", "webp"].includes(ext)) {
    return NextResponse.json({ error: "Недопустимый формат" }, { status: 400 });
  }
  if (file.size > 15 * 1024 * 1024) {
    return NextResponse.json({ error: "Файл слишком большой (макс. 15 МБ)" }, { status: 400 });
  }

  // Magic bytes check — prevent polyglot/non-image uploads
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = header[0] === 0xFF && header[1] === 0xD8 && header[2] === 0xFF;
  const isPng  = header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4E && header[3] === 0x47;
  const isWebP = header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
                 header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50;
  if (!isJpeg && !isPng && !isWebP) {
    return NextResponse.json({ error: "Недопустимый формат файла" }, { status: 400 });
  }

  // Delete old cover from storage (best-effort)
  const profile = await db.profile.findUnique({
    where: { userId: session.user.id },
    select: { coverUrl: true },
  });
  if (profile?.coverUrl) await deletePhotos([profile.coverUrl]).catch(() => {});

  const buffer = Buffer.from(await file.arrayBuffer());
  const url = await uploadPhoto(session.user.id, buffer, ext);

  await db.profile.update({
    where: { userId: session.user.id },
    data: { coverUrl: url },
  });

  return NextResponse.json({ url });
}

// DELETE /api/profile/cover — remove cover image
export async function DELETE(_req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await db.profile.findUnique({
    where: { userId: session.user.id },
    select: { coverUrl: true },
  });
  if (profile?.coverUrl) await deletePhotos([profile.coverUrl]).catch(() => {});

  await db.profile.update({
    where: { userId: session.user.id },
    data: { coverUrl: null },
  });

  return NextResponse.json({ ok: true });
}
