import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { validateTurnstile } from "@/lib/turnstile";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { z } from "zod";

const schema = z.object({
  email:          z.string().email().max(254),
  subject:        z.string().min(1).max(200),
  message:        z.string().min(10).max(5000),
  turnstileToken: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await rateLimit(`support:${ip}`, 5, 60 * 60_000);
    if (!rl.ok) {
      return NextResponse.json({ error: "Слишком много обращений. Попробуйте через час." }, { status: 429 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Неверный запрос" }, { status: 400 });

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Заполните все поля корректно" }, { status: 422 });
    }

    const captchaOk = await validateTurnstile(parsed.data.turnstileToken);
    if (!captchaOk) {
      return NextResponse.json({ error: "Пройдите проверку CAPTCHA" }, { status: 400 });
    }

    const { email, subject, message } = parsed.data;
    await db.supportTicket.create({ data: { email, subject, message } });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка сервера. Попробуйте позже." }, { status: 500 });
  }
}
