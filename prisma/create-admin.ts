import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const email = "admin@vismatch.ru";
  const password = "Admin1234!";

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Аккаунт уже существует, пересоздаём...");
    await db.user.delete({ where: { email } });
  }

  const hash = await bcrypt.hash(password, 12);

  const user = await db.user.create({
    data: {
      email,
      password: hash,
      profile: {
        create: {
          username: "admin",
          displayName: "VisMatch Admin",
          bio: "Администратор сервиса VisMatch",
          birthDate: new Date("1990-01-01"),
          gender: "Другой",
          orientation: "Другое",
          country: "RU",
          lookingFor: "",
          interests: "",
          languages: "",
          prefGender: "",
          prefBodyTypes: "",
          prefHairColors: "",
          isVerified: true,
        },
      },
      subscription: {
        create: {
          plan: "VIP",
          isActive: true,
          startDate: new Date(),
          endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 10)),
        },
      },
    },
  });

  console.log(`✅ Админ создан:`);
  console.log(`   Email:    ${email}`);
  console.log(`   Пароль:   ${password}`);
  console.log(`   Username: @admin`);
  console.log(`   Plan:     VIP (10 лет)`);
  console.log(`   ID:       ${user.id}`);
}

main().catch(console.error).finally(() => db.$disconnect());
