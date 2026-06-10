import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const FAKE_USERS = [
  {
    email: "alina.k@example.com",
    username: "alina_k",
    displayName: "Алина",
    gender: "Женский",
    orientation: "Гетеро",
    birthDate: new Date("1999-03-15"),
    height: 168,
    bodyType: "Спортивное",
    hairColor: "Тёмные",
    eyeColor: "Карие",
    ethnicity: "Европейская",
    hasTattoos: true,
    hasPiercings: false,
    lookingFor: "Флирт,Секс",
    interests: "Фитнес,Музыка,Путешествия",
    bio: "Люблю спорт и путешествия. Ищу интересного человека для общения и не только 😏",
    city: "Москва",
    country: "RU",
    plan: "VIP",
  },
  {
    email: "masha.v@example.com",
    username: "masha_v",
    displayName: "Маша",
    gender: "Женский",
    orientation: "Би",
    birthDate: new Date("2001-07-22"),
    height: 162,
    bodyType: "Пышное",
    hairColor: "Светлые",
    eyeColor: "Голубые",
    ethnicity: "Европейская",
    hasTattoos: false,
    hasPiercings: true,
    lookingFor: "Общение,Флирт,Отношения",
    interests: "Кино,Мода,Танцы,Фото",
    bio: "Студентка, фотограф-любитель. Обожаю кино и моду 🎬✨",
    city: "Санкт-Петербург",
    country: "RU",
    plan: "PLUS",
  },
  {
    email: "kate.z@example.com",
    username: "kate_z",
    displayName: "Катя",
    gender: "Женский",
    orientation: "Гетеро",
    birthDate: new Date("1997-11-08"),
    height: 172,
    bodyType: "Обычное",
    hairColor: "Рыжие",
    eyeColor: "Зелёные",
    ethnicity: "Европейская",
    hasTattoos: true,
    hasPiercings: true,
    lookingFor: "Секс,Флирт",
    interests: "Искусство,Музыка,Чтение,Природа",
    bio: "Художник и дерзкая личность. Скучное — не моё 🔥",
    city: "Екатеринбург",
    country: "RU",
  },
  {
    email: "diana.m@example.com",
    username: "diana_m",
    displayName: "Диана",
    gender: "Женский",
    orientation: "Гетеро",
    birthDate: new Date("2000-05-30"),
    height: 165,
    bodyType: "Худощавое",
    hairColor: "Чёрные",
    eyeColor: "Серые",
    ethnicity: "Азиатская",
    hasTattoos: false,
    hasPiercings: false,
    lookingFor: "Отношения,Общение",
    interests: "Кулинария,Путешествия,Технологии,Игры",
    bio: "Люблю готовить и исследовать новые места. Ищу своего человека 💫",
    city: "Казань",
    country: "RU",
  },
  {
    email: "nikita.p@example.com",
    username: "nikita_p",
    displayName: "Никита",
    gender: "Мужской",
    orientation: "Гетеро",
    birthDate: new Date("1995-09-14"),
    height: 185,
    bodyType: "Спортивное",
    hairColor: "Тёмные",
    eyeColor: "Карие",
    ethnicity: "Европейская",
    hasTattoos: true,
    hasPiercings: false,
    lookingFor: "Флирт,Секс,Отношения",
    interests: "Спорт,Путешествия,Игры,Технологии",
    bio: "Тренер, люблю активный образ жизни. Не ищу ничего серьёзного 🏋️",
    city: "Москва",
    country: "RU",
  },
];

async function main() {
  console.log("Seeding fake users...");

  for (const u of FAKE_USERS) {
    const existing = await db.user.findUnique({ where: { email: u.email } });
    if (existing) {
      console.log(`Skip existing: ${u.email}`);
      continue;
    }

    const hash = await bcrypt.hash("password123", 10);
    const user = await db.user.create({
      data: { email: u.email, password: hash },
    });

    await db.profile.create({
      data: {
        userId: user.id,
        username: u.username,
        displayName: u.displayName,
        gender: u.gender,
        orientation: u.orientation,
        birthDate: u.birthDate,
        height: u.height,
        bodyType: u.bodyType,
        hairColor: u.hairColor,
        eyeColor: u.eyeColor,
        ethnicity: u.ethnicity,
        hasTattoos: u.hasTattoos,
        hasPiercings: u.hasPiercings,
        lookingFor: u.lookingFor,
        interests: u.interests,
        bio: u.bio,
        city: u.city,
        country: u.country,
        prefGender: "",
        prefBodyTypes: "",
        prefHairColors: "",
        prefAgeMin: 18,
        prefAgeMax: 50,
        avatarUrl: null,
      },
    });

    // Optional premium subscription for visual testing of badges
    const plan = (u as { plan?: string }).plan;
    if (plan && plan !== "FREE") {
      const end = new Date();
      end.setMonth(end.getMonth() + 1);
      await db.subscription.create({
        data: {
          userId: user.id,
          plan: plan as "LITE" | "PLUS" | "VIP",
          startDate: new Date(),
          endDate: end,
          isActive: true,
        },
      });
    }

    console.log(`Created: ${u.displayName} (${u.email})${plan && plan !== "FREE" ? ` [${plan}]` : ""}`);
  }

  // Admin account
  const adminEmail = "admin@vismatch.ru";
  const adminExists = await db.user.findUnique({ where: { email: adminEmail } });
  if (!adminExists) {
    const hash = await bcrypt.hash("Admin2024!", 12);
    const admin = await db.user.create({ data: { email: adminEmail, password: hash } });
    await db.profile.create({
      data: {
        userId: admin.id,
        username: "admin",
        displayName: "Admin",
        birthDate: new Date("1990-01-01"),
        gender: "Мужской",
        orientation: "Гетеро",
        height: 180,
        bodyType: "Обычное",
        hairColor: "Тёмные",
        eyeColor: "Карие",
        hasTattoos: false,
        hasPiercings: false,
        lookingFor: "",
        interests: "",
        bio: "Администратор VisMatch",
        city: "Москва",
        country: "RU",
        prefGender: "",
        prefBodyTypes: "",
        prefHairColors: "",
        prefAgeMin: 18,
        prefAgeMax: 80,
        isVerified: true,
      },
    });
    console.log("Created: Admin (admin@vismatch.ru)");
  }

  console.log("Done!");
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect());
