import { auth } from "@/auth";
import { rateLimit } from "@/lib/rate-limit";
import { startAVSVerification } from "@/lib/verification";
import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/verification/start
 * Creates a Persona inquiry and returns the hosted verification URL.
 * In dev (no credentials) auto-approves and returns /profile?verified=true.
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const rl = await rateLimit(`verify:${userId}`, 5, 3_600_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Слишком много попыток. Подожди час." },
      { status: 429 }
    );
  }

  try {
    const base = process.env.NEXTAUTH_URL ?? new URL(req.url).origin;
    const callbackUrl = `${base}/api/verification/callback`;

    const { url, inquiryId, sessionToken } = await startAVSVerification(userId, callbackUrl);
    return NextResponse.json({ url, inquiryId, sessionToken });
  } catch (err) {
    console.error("[verification/start]", err);
    return NextResponse.json(
      { error: "Ошибка сервиса верификации. Попробуй ещё раз." },
      { status: 500 }
    );
  }
}
