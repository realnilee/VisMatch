import { auth } from "@/auth";
import { getVerificationStatus } from "@/lib/verification";
import { NextResponse } from "next/server";

// GET /api/verification/status
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const status = await getVerificationStatus(session.user.id);
    return NextResponse.json(status);
  } catch (err) {
    console.error("[verification/status]", err);
    return NextResponse.json({ status: "NONE", isVerified: false }, { status: 500 });
  }
}
