import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const payment = await db.payment.findUnique({
    where: { yookassaId: id },
    select: { status: true, type: true, amount: true, metadata: true, userId: true },
  });

  if (!payment || payment.userId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({
    status: payment.status,
    type: payment.type,
    amount: payment.amount,
    metadata: JSON.parse(payment.metadata),
  });
}
