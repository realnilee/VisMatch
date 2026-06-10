import { auth } from "@/auth";
import { db } from "@/lib/db";
import { uploadPhoto, deletePhotos } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

// POST /api/profile/cover — upload a new cover image
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rl = rateLimit(`cover:${session.user.id}`, 5, 60_000);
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
