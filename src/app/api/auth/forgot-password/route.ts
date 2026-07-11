import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { generateSecureToken, tokenExpiresAt } from "@/lib/tokens";
import { sendPasswordResetEmail } from "@/lib/email";
import { validateTurnstile } from "@/lib/turnstile";
import { z } from "zod";

const schema = z.object({
  email:          z.string().email(),
  turnstileToken: z.string().optional(),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await rateLimit(`forgot-pwd:${ip}`, 5, 60 * 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком много попыток. Подождите час." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Неверный email" }, { status: 422 });
  }

  const { email, turnstileToken } = parsed.data;

  const captchaOk = await validateTurnstile(turnstileToken);
  if (!captchaOk) {
    return NextResponse.json({ error: "Пройдите проверку CAPTCHA" }, { status: 400 });
  }

  // Always return success to prevent user enumeration
  const user = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (user) {
    // Invalidate old tokens
    await db.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data:  { usedAt: new Date() },
    });

    const token = generateSecureToken();
    await db.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt: tokenExpiresAt(60) },
    });

    sendPasswordResetEmail(email, token).catch((err) => {
      console.error("[email] Failed to send password reset email:", err);
    });
  }

  return NextResponse.json({ ok: true });
}
