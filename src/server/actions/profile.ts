"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { deleteUserFolder } from "@/lib/storage";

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
}

export async function updateProfile(data: ProfileUpdateData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Не авторизован" };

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
