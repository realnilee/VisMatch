"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";

interface OnboardingData {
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
  city: string;
}

export async function saveProfile(data: OnboardingData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Не авторизован" };

  const username = generateUsername(data.displayName);

  const existing = await db.profile.findUnique({ where: { userId: session.user.id } });
  if (existing) return { error: "Профиль уже создан" };

  // Ensure username is unique
  let finalUsername = username;
  const taken = await db.profile.findUnique({ where: { username } });
  if (taken) finalUsername = `${username}${Math.floor(Math.random() * 9000) + 1000}`;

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
      city: data.city || null,
    },
  });

  return { success: true };
}

function generateUsername(displayName: string) {
  return displayName
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-zа-яё0-9_]/gi, "")
    .slice(0, 20) || "user";
}
