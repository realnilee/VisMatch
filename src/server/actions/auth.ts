"use server";

import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { validateTurnstile } from "@/lib/turnstile";
import { generateSecureToken, tokenExpiresAt } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/email";
import { markPostRegBypass } from "@/lib/post-reg-bypass";
import { headers } from "next/headers";

interface RegisterInput {
  email:          string;
  password:       string;
  turnstileToken: string;
}

export async function registerUser(input: RegisterInput) {
  const { email, password, turnstileToken } = input;

  // Rate limit by IP: 3 registrations per hour
  const ip = getClientIp(new Request("http://x", { headers: await headers() }));
  const rl = await rateLimit(`register:${ip}`, 3, 60 * 60_000);
  if (!rl.ok) {
    return { error: "Слишком много попыток регистрации. Попробуйте через час." };
  }

  // Validate CAPTCHA
  const captchaOk = await validateTurnstile(turnstileToken);
  if (!captchaOk) {
    return { error: "Пройдите проверку CAPTCHA" };
  }

  if (!email || !password) {
    return { error: "Заполните все поля" };
  }
  if (password.length < 8) {
    return { error: "Пароль должен быть не менее 8 символов" };
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Этот email уже используется" };
  }

  const hash = await bcrypt.hash(password, 12);

  const user = await db.user.create({
    data: { email, password: hash },
  });

  // Create email verification token (TTL: 24h) and send email
  const token = generateSecureToken();
  await db.emailVerificationToken.create({
    data: {
      userId:    user.id,
      token,
      expiresAt: tokenExpiresAt(24 * 60),
    },
  });

  // Fire-and-forget — don't block registration if email fails
  sendVerificationEmail(email, token).catch((err) => {
    console.error("[email] Failed to send verification email:", err);
  });

  // Allow one-time bypass of CAPTCHA for the immediate auto-login that follows
  markPostRegBypass(email);

  // Create welcome notification about email verification
  await db.notification.create({
    data: {
      userId: user.id,
      type: "SYSTEM",
      title: "Подтвердите email",
      body: "Мы отправили письмо с подтверждением. Проверьте почту и нажмите на ссылку — это займёт секунду.",
      link: "/verify-email?pending=1",
    },
  }).catch(() => {}); // non-blocking

  return { success: true };
}
