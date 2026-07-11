import { auth } from "@/auth";
import { completeVerification } from "@/lib/verification";
import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/verification/complete
 * Called by the Persona SDK onComplete callback (client-side) instead of the
 * server-to-server redirect callback. Takes inquiryId, re-fetches status from
 * Persona server-side, updates DB.
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let inquiryId: string | undefined;
  try {
    const body = await req.json() as { inquiryId?: string };
    inquiryId = body.inquiryId;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!inquiryId) {
    return NextResponse.json({ error: "Missing inquiryId" }, { status: 400 });
  }

  try {
    const { passed } = await completeVerification(inquiryId, session.user.id);
    return NextResponse.json({ passed });
  } catch (err) {
    console.error("[verification/complete]", err);
    return NextResponse.json({ error: "Verification check failed" }, { status: 500 });
  }
}
