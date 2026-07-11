import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  token:    z.string().min(1),
  password: z.string().min(8).max(128),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = await rateLimit(`reset-pwd:${ip}`, 10, 60 * 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком много попыток." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Пароль слишком короткий (минимум 8 символов)" }, { status: 422 });
  }

  const { token, password } = parsed.data;

  const record = await db.passwordResetToken.findUnique({ where: { token } });

  if (!record)                        return NextResponse.json({ error: "Неверная ссылка" },          { status: 400 });
  if (record.usedAt)                  return NextResponse.json({ error: "Ссылка уже использована" },  { status: 400 });
  if (record.expiresAt < new Date())  return NextResponse.json({ error: "Ссылка устарела" },          { status: 400 });

  const hash = await bcrypt.hash(password, 12);

  await Promise.all([
    db.user.update({
      where: { id: record.userId },
      data:  { password: hash },
    }),
    db.passwordResetToken.update({
      where: { id: record.id },
      data:  { usedAt: new Date() },
    }),
    // Invalidate all other reset tokens for this user
    db.passwordResetToken.updateMany({
      where: { userId: record.userId, id: { not: record.id }, usedAt: null },
      data:  { usedAt: new Date() },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
