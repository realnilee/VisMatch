import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(new URL("/verify-email?error=invalid", req.url));
  }

  const record = await db.emailVerificationToken.findUnique({ where: { token } });

  if (!record) {
    return NextResponse.redirect(new URL("/verify-email?error=invalid", req.url));
  }
  if (record.usedAt) {
    return NextResponse.redirect(new URL("/verify-email?error=used", req.url));
  }
  if (record.expiresAt < new Date()) {
    return NextResponse.redirect(new URL("/verify-email?error=expired", req.url));
  }

  // Mark token as used and set emailVerified on user
  await Promise.all([
    db.emailVerificationToken.update({
      where: { id: record.id },
      data:  { usedAt: new Date() },
    }),
    db.user.update({
      where: { id: record.userId },
      data:  { emailVerified: new Date() },
    }),
  ]);

  return NextResponse.redirect(new URL("/verify-email?success=1", req.url));
}
