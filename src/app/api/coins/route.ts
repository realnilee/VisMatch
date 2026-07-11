import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/coins — returns current user's coin balance
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ balance: 0 });

  const bal = await db.coinBalance.findUnique({
    where: { userId: session.user.id },
    select: { balance: true },
  });
  return NextResponse.json({ balance: bal?.balance ?? 0 });
}
