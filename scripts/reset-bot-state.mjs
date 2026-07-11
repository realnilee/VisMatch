import { readFileSync } from "fs";
import { resolve } from "path";
import { PrismaClient } from "@prisma/client";

const envFile = readFileSync(resolve(process.cwd(), ".env"), "utf-8");
for (const line of envFile.split("\n")) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)="?([^"]*)"?/);
  if (m) process.env[m[1]] = m[2];
}

const db = new PrismaClient();

// Reset all BotState records that are in cooling/ended or have old conversationStartedAt
const result = await db.botState.updateMany({
  where: {
    OR: [
      { stage: { in: ["cooling", "ended"] } },
      // Reset any state older than 2 days (stale from debugging)
      { conversationStartedAt: { lt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) } },
    ],
  },
  data: {
    stage: "active",
    coolingStartedAt: null,
    conversationStartedAt: new Date(),
  },
});

console.log(`Reset ${result.count} BotState record(s) to active`);

// Also reset exhausted pending replies so they don't block
const pending = await db.botPendingReply.updateMany({
  where: { retries: { gte: 3 }, status: "pending" },
  data: { status: "done" },
});
console.log(`Marked ${pending.count} exhausted BotPendingReply as done`);

await db.$disconnect();
