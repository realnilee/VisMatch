import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const profile = await db.profile.findUnique({
    where: { username: "aiksi" },
    select: { userId: true, displayName: true },
  });

  if (!profile) {
    console.error("User @aiksi not found.");
    process.exit(1);
  }

  const end = new Date();
  end.setFullYear(end.getFullYear() + 1);

  await db.subscription.upsert({
    where: { userId: profile.userId },
    update: { plan: "PLUS", isActive: true, startDate: new Date(), endDate: end },
    create: { userId: profile.userId, plan: "PLUS", isActive: true, startDate: new Date(), endDate: end },
  });

  console.log(`PLUS granted to ${profile.displayName} (@aiksi) until ${end.toLocaleDateString("ru-RU")}`);
}

main().catch(console.error).finally(() => db.$disconnect());
