"use server";

import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { deleteUserFolder } from "@/lib/storage";
import { moderateFields } from "@/lib/moderation";

interface ProfileUpdateData {
  displayName: string;
  bio: string;
  city: string;
  country: string;
  bodyType: string;
  hairColor: string;
  eyeColor: string;
  lookingFor: string[];
  interests: string[];
  smoking?: string;
  alcohol?: string;
  sport?: string;
  languages?: string[];
  dayMode?: string;
  occupation?: string;
  profession?: string;
  education?: string;
  relationship?: string;
  wantsChildren?: string;
  hasChildren?: boolean;
}

export async function updateProfile(data: ProfileUpdateData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Не авторизован" };

  const mod = moderateFields({
    displayName: data.displayName,
    bio: data.bio,
    city: data.city,
    bodyType: data.bodyType,
    hairColor: data.hairColor,
    eyeColor: data.eyeColor,
  });
  if (!mod.ok) return { error: mod.reason! };

  await db.profile.update({
    where: { userId: session.user.id },
    data: {
      displayName: data.displayName || undefined,
      bio: data.bio || null,
      city: data.city || null,
      country: data.country || undefined,
      bodyType: data.bodyType || null,
      hairColor: data.hairColor || null,
      eyeColor: data.eyeColor || null,
      lookingFor: data.lookingFor.join(","),
      interests: data.interests.join(","),
      smoking: data.smoking || null,
      alcohol: data.alcohol || null,
      sport: data.sport || null,
      languages: data.languages ? data.languages.join(",") : undefined,
      dayMode: data.dayMode || null,
      occupation: data.occupation || null,
      profession: data.profession || null,
      education: data.education || null,
      relationship: data.relationship || null,
      wantsChildren: data.wantsChildren || null,
      hasChildren: data.hasChildren ?? undefined,
    },
  });

  return { success: true };
}

export async function deleteAccount() {
  const session = await auth();
  if (!session?.user?.id) return { error: "Не авторизован" };

  const userId = session.user.id;

  // Clean up Storage photos first (best-effort), then cascade-delete the user.
  await deleteUserFolder(userId);
  await db.user.delete({ where: { id: userId } });

  return { success: true };
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Не авторизован" };

  if (newPassword.length < 8) return { error: "Пароль должен быть не менее 8 символов" };

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { password: true },
  });
  if (!user?.password) return { error: "Смена пароля недоступна для этого аккаунта" };

  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return { error: "Неверный текущий пароль" };

  const hash = await bcrypt.hash(newPassword, 12);
  await db.user.update({ where: { id: session.user.id }, data: { password: hash } });

  return { success: true };
}
