"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { moderateFields } from "@/lib/moderation";
import { VERIFICATION_ENABLED } from "@/lib/verification";

interface OnboardingData {
  username: string;
  displayName: string;
  birthDate: string;
  gender: string;
  orientation: string;
  height: number | null;
  bodyType: string;
  hairColor: string;
  eyeColor: string;
  ethnicity: string;
  hasTattoos: boolean;
  hasPiercings: boolean;
  lookingFor: string[];
  interests: string[];
  bio: string;
  smoking?: string;
  alcohol?: string;
  sport?: string;
  languages?: string[];
  dayMode?: string;
  city: string;
  country: string;
  prefGenders: string[];
  prefAgeMin: number;
  prefAgeMax: number;
  prefBodyTypes: string[];
  prefHairColors: string[];
}

export async function saveProfile(data: OnboardingData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Не авторизован" };

  const userExists = await db.user.findUnique({ where: { id: session.user.id } });
  if (!userExists) return { error: "Пользователь не найден. Попробуй войти заново." };

  const mod = moderateFields({
    displayName: data.displayName,
    bio: data.bio,
    city: data.city,
    hairColorCustom: data.hairColor,
    eyeColorCustom: data.eyeColor,
    ethnicityCustom: data.ethnicity,
  });
  if (!mod.ok) return { error: mod.reason! };

  const existing = await db.profile.findUnique({ where: { userId: session.user.id } });
  if (existing) return { error: "Профиль уже создан" };

  // Server-side verification enforcement: require an approved VerificationSession
  let isVerified = false;
  let verificationProvider: string | null = null;

  if (VERIFICATION_ENABLED) {
    const approvedSession = await db.verificationSession.findFirst({
      where: { userId: session.user.id, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      select: { provider: true },
    });
    if (!approvedSession) {
      return { error: "Сначала пройди верификацию личности (шаг 6)." };
    }
    isVerified = true;
    verificationProvider = approvedSession.provider;
  }

  const baseUsername =
    data.username.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20) || "user";
  let finalUsername = baseUsername;
  const taken = await db.profile.findUnique({ where: { username: baseUsername } });
  if (taken) finalUsername = `${baseUsername}${Math.floor(Math.random() * 9000) + 1000}`;

  await db.profile.create({
    data: {
      userId: session.user.id,
      username: finalUsername,
      displayName: data.displayName,
      birthDate: new Date(data.birthDate),
      gender: data.gender,
      orientation: data.orientation,
      height: data.height,
      bodyType: data.bodyType || null,
      hairColor: data.hairColor || null,
      eyeColor: data.eyeColor || null,
      ethnicity: data.ethnicity || null,
      hasTattoos: data.hasTattoos,
      hasPiercings: data.hasPiercings,
      lookingFor: data.lookingFor.join(","),
      interests: data.interests.join(","),
      bio: data.bio || null,
      smoking: data.smoking || null,
      alcohol: data.alcohol || null,
      sport: data.sport || null,
      languages: data.languages ? data.languages.join(",") : "",
      dayMode: data.dayMode || null,
      city: data.city || null,
      country: data.country || "RU",
      prefGender: data.prefGenders.join(","),
      prefAgeMin: data.prefAgeMin,
      prefAgeMax: data.prefAgeMax,
      prefBodyTypes: data.prefBodyTypes.join(","),
      prefHairColors: data.prefHairColors.join(","),
      isVerified,
      verifyStatus: isVerified ? "APPROVED" : "NONE",
      verifiedAt: isVerified ? new Date() : null,
      verificationProvider: verificationProvider ?? null,
    },
  });

  // Female users automatically receive a lifetime PLUS subscription.
  if (data.gender === "Женский") {
    const now = new Date();
    await db.subscription.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        plan: "PLUS",
        status: "ACTIVE",
        isActive: true,
        isLifetime: true,
        startDate: now,
        endDate: null,
      },
      update: {
        plan: "PLUS",
        status: "ACTIVE",
        isActive: true,
        isLifetime: true,
        endDate: null,
      },
    });
  }

  return { success: true };
}
