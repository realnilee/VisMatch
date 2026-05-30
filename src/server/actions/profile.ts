"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";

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
    },
  });

  return { success: true };
}

export async function deleteAccount() {
  const session = await auth();
  if (!session?.user?.id) return { error: "Не авторизован" };

  // PostgreSQL onDelete: Cascade handles all related records automatically
  await db.user.delete({ where: { id: session.user.id } });

  return { success: true };
}
