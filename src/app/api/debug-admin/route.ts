import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

/** Temporary debug endpoint — DELETE after diagnosing admin access issue */
export async function GET() {
  const session = await auth();

  if (!session?.user) return NextResponse.json({ step: "FAIL: no session" });

  const userId = session.user.id;
  if (!userId) return NextResponse.json({ step: "FAIL: no userId", session });

  // Replicate admin/layout.tsx Promise.all exactly
  let dbUser = null, openReports = null, pendingVerif = null;
  let error1 = null, error2 = null, error3 = null;

  try {
    dbUser = await db.user.findUnique({ where: { id: userId }, select: { id: true, email: true, role: true } });
  } catch (e) { error1 = String(e); }

  try {
    openReports = await db.report.count({ where: { status: "OPEN" } });
  } catch (e) { error2 = String(e); }

  try {
    pendingVerif = await db.verificationRequest.count({ where: { status: "PENDING" } });
  } catch (e) { error3 = String(e); }

  return NextResponse.json({
    userId,
    email: session.user.email,
    dbUser,
    openReports,
    pendingVerif,
    errors: { dbUser: error1, report: error2, verificationRequest: error3 },
    wouldRedirect: !dbUser || dbUser.role !== "ADMIN",
  });
}
