import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { uploadPhoto } from "@/lib/storage";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const req = await db.verificationRequest.findUnique({
    where: { userId: session.user.id },
    select: { status: true, note: true, createdAt: true },
  });

  return NextResponse.json({ request: req ?? null });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;

  // 3 attempts per 24h per user
  const rl = await rateLimit(`verify-req:${userId}`, 3, 24 * 60 * 60_000);
  if (!rl.ok) return NextResponse.json({ error: "Слишком много попыток" }, { status: 429 });

  // Check already verified
  const profile = await db.profile.findUnique({
    where: { userId },
    select: { isVerified: true },
  });
  if (profile?.isVerified) {
    return NextResponse.json({ error: "Аккаунт уже верифицирован" }, { status: 400 });
  }

  // Check if there's already a pending request
  const existing = await db.verificationRequest.findUnique({ where: { userId } });
  if (existing?.status === "PENDING") {
    return NextResponse.json({ error: "Заявка уже отправлена — ожидайте проверки" }, { status: 400 });
  }

  const formData = await request.formData();
  const file = formData.get("selfie") as File | null;
  if (!file) return NextResponse.json({ error: "Файл не прикреплён" }, { status: 400 });

  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "Файл слишком большой (макс. 10 МБ)" }, { status: 400 });
  }

  // Magic bytes check — prevent polyglot/non-image uploads
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = header[0] === 0xFF && header[1] === 0xD8 && header[2] === 0xFF;
  const isPng  = header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4E && header[3] === 0x47;
  const isWebP = header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46 &&
                 header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50;
  if (!isJpeg && !isPng && !isWebP) {
    return NextResponse.json({ error: "Допустимые форматы: JPEG, PNG, WebP" }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";

  let selfieUrl: string;
  try {
    selfieUrl = await uploadPhoto(userId, buffer, ext);
  } catch {
    return NextResponse.json({ error: "Ошибка загрузки фото" }, { status: 500 });
  }

  // Upsert: allow retry after rejection
  await db.verificationRequest.upsert({
    where: { userId },
    create: { userId, selfieUrl, status: "PENDING" },
    update: { selfieUrl, status: "PENDING", note: null },
  });

  return NextResponse.json({ success: true });
}
