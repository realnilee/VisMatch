import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/gifts — public catalog (no auth needed, prices are public)
export async function GET() {
  const gifts = await db.gift.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true, emoji: true, price: true, sortOrder: true, imageUrl: true },
  });
  return NextResponse.json(gifts);
}
