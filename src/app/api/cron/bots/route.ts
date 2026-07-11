import { db } from "@/lib/db";
import { processBotReply } from "@/lib/bot-engine";
import { NextRequest, NextResponse } from "next/server";

// Protected by CRON_SECRET — must be set in production ENV
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET not configured" }, { status: 503 });
  }
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Find all pending replies ready to process
  const pending = await db.botPendingReply.findMany({
    where: {
      status: "pending",
      scheduledAt: { lte: new Date() },
      retries: { lt: 3 },
    },
    orderBy: { scheduledAt: "asc" },
    take: 10, // process at most 10 per cron tick
    select: { id: true },
  });

  if (pending.length === 0) {
    return NextResponse.json({ processed: 0 });
  }

  // Process in parallel (max 5 concurrent to respect rate limits)
  const results = await Promise.allSettled(
    pending.map((p) => processBotReply(p.id))
  );

  let success = 0, failed = 0;
  const errors: string[] = [];
  for (let i = 0; i < results.length; i++) {
    if (results[i].status === "fulfilled") {
      success++;
    } else {
      failed++;
      const err = (results[i] as PromiseRejectedResult).reason;
      const msg = err?.message ?? String(err);
      errors.push(msg);
      console.error(`Bot reply ${pending[i].id} failed:`, msg, err?.stack?.slice(0, 300));
      await db.botPendingReply.update({
        where: { id: pending[i].id },
        data: { status: "pending", retries: { increment: 1 } },
      }).catch(() => {});
    }
  }

  return NextResponse.json({ processed: success, failed, errors });
}
