import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { generateSecureToken, tokenExpiresAt } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/email";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;

  const rl = await rateLimit(`resend-verify:${userId}`, 3, 60 * 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком много попыток. Попробуйте через час." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({})) as { email?: string };
  const newEmail = typeof body?.email === "string" ? body.email.trim().toLowerCase() : null;

  const user = await db.user.findUnique({
    where:  { id: userId },
    select: { email: true, emailVerified: true },
  });
  if (!user) return NextResponse.json({ error: "Пользователь не найден" }, { status: 404 });
  if (user.emailVerified) return NextResponse.json({ error: "Email уже подтверждён" }, { status: 400 });

  let targetEmail = user.email;

  // Optional email change
  if (newEmail && newEmail !== user.email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      return NextResponse.json({ error: "Неверный формат email" }, { status: 422 });
    }
    const taken = await db.user.findUnique({ where: { email: newEmail }, select: { id: true } });
    if (taken) {
      return NextResponse.json({ error: "Этот email уже используется" }, { status: 409 });
    }
    await db.user.update({ where: { id: userId }, data: { email: newEmail } });
    targetEmail = newEmail;
  }

  // Invalidate old tokens
  await db.emailVerificationToken.updateMany({
    where: { userId, usedAt: null },
    data:  { usedAt: new Date() },
  });

  const token = generateSecureToken();
  await db.emailVerificationToken.create({
    data: { userId, token, expiresAt: tokenExpiresAt(24 * 60) },
  });

  await sendVerificationEmail(targetEmail, token);

  return NextResponse.json({ ok: true });
}
