import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const user = await db.user.findUnique({ where: { email: "admin@vismatch.ru" } });
  if (!user) {
    console.error("Admin user not found. Run seed first.");
    process.exit(1);
  }

  const end = new Date();
  end.setFullYear(end.getFullYear() + 10); // 10 лет

  await db.subscription.upsert({
    where: { userId: user.id },
    update: { plan: "VIP", isActive: true, endDate: end, startDate: new Date() },
    create: { userId: user.id, plan: "VIP", isActive: true, startDate: new Date(), endDate: end },
  });

  console.log(`VIP granted to admin@vismatch.ru until ${end.toLocaleDateString()}`);
}

main().catch(console.error).finally(() => db.$disconnect());
