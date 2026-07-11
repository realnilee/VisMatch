import { NextRequest, NextResponse } from "next/server";
import { completeVerification } from "@/lib/verification";
import { db } from "@/lib/db";

/**
 * GET /api/verification/callback
 *
 * Persona redirects here after the user completes the hosted flow.
 * Query params from Persona: inquiry-id, status (client hint — not trusted)
 *
 * Smart redirect:
 *   - passed + no profile  → /onboarding   (new user, just registered)
 *   - passed + has profile → /profile?verified=true  (existing user re-verifying)
 *   - failed               → /verify?failed=true
 */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const inquiryId = searchParams.get("inquiry-id");

  if (!inquiryId) {
    return NextResponse.redirect(`${origin}/verify?failed=true`);
  }

  try {
    const { passed, userId } = await completeVerification(inquiryId);

    if (!passed || !userId) {
      return NextResponse.redirect(`${origin}/verify?failed=true`);
    }

    // Decide where to send the user
    const profile = await db.profile.findUnique({
      where: { userId },
      select: { id: true },
    });

    // Both cases: show "done" page in this tab — the original tab polls and
    // handles its own redirect to /onboarding or /profile
    return NextResponse.redirect(`${origin}/verify/done`);
  } catch (err) {
    console.error("[verification/callback]", err);
    return NextResponse.redirect(`${origin}/verify?failed=true`);
  }
}
