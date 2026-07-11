import { auth } from "@/auth";
import { db } from "@/lib/db";
import { uploadVideo, deleteVideo } from "@/lib/storage";
import { rateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

const MAX_DURATION_HINT = 30; // seconds — client enforces; we validate file size as proxy
const MAX_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const sub = await db.subscription.findUnique({
    where: { userId: session.user.id },
    select: { plan: true, isActive: true },
  });
  if (!sub?.isActive || sub.plan !== "VIP") {
    return NextResponse.json({ error: "Только для VIP" }, { status: 403 });
  }

  const rl = await rateLimit(`video:${session.user.id}`, 5, 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Слишком много попыток" }, { status: 429 });

  const formData = await req.formData();
  const file = formData.get("video") as File | null;

  if (!file) return NextResponse.json({ error: "Файл не найден" }, { status: 400 });

  const ext = (file.name.split(".").pop() ?? "").toLowerCase();
  if (!["mp4", "webm"].includes(ext)) {
    return NextResponse.json({ error: "Только MP4 и WebM" }, { status: 400 });
  }
  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: "Максимальный размер 50 МБ" }, { status: 400 });
  }

  // Delete old video from storage if exists
  const existing = await db.profile.findUnique({
    where: { userId: session.user.id },
    select: { videoUrl: true },
  });
  if (existing?.videoUrl) {
    await deleteVideo(existing.videoUrl);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const url = await uploadVideo(session.user.id, buffer, ext);

  await db.profile.update({
    where: { userId: session.user.id },
    data: { videoUrl: url },
  });

  void MAX_DURATION_HINT; // used by client
  return NextResponse.json({ url });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await db.profile.findUnique({
    where: { userId: session.user.id },
    select: { videoUrl: true },
  });

  if (profile?.videoUrl) {
    await deleteVideo(profile.videoUrl);
    await db.profile.update({
      where: { userId: session.user.id },
      data: { videoUrl: null },
    });
  }

  return NextResponse.json({ ok: true });
}
