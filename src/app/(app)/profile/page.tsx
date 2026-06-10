import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { ProfileClient } from "./ProfileClient";
import { getZodiac, resolvePlan, profileCompleteness } from "@/lib/profile-utils";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;

  const [user, photos, matchCount, likeCount] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        subscription: { select: { plan: true, isActive: true, endDate: true } },
        profile: true,
      },
    }),
    db.photo.findMany({ where: { userId }, orderBy: { order: "asc" } }),
    db.match.count({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
    }),
    db.like.count({ where: { toUserId: userId } }),
  ]);

  if (!user?.profile) redirect("/onboarding");
  const profile = user.profile;

  const age = Math.floor((Date.now() - new Date(profile.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25));
  const zodiac = getZodiac(profile.birthDate);
  const plan = resolvePlan(user.subscription);
  const completeness = profileCompleteness({
    bio: profile.bio,
    city: profile.city,
    height: profile.height,
    bodyType: profile.bodyType,
    hairColor: profile.hairColor,
    eyeColor: profile.eyeColor,
    interests: profile.interests,
    lookingFor: profile.lookingFor,
    smoking: profile.smoking,
    alcohol: profile.alcohol,
    sport: profile.sport,
    languages: profile.languages,
    dayMode: profile.dayMode,
    photoCount: photos.length,
  });

  return (
    <ProfileClient
      profile={{
        displayName: profile.displayName,
        username: profile.username,
        age,
        city: profile.city,
        country: profile.country,
        bio: profile.bio,
        avatarUrl: profile.avatarUrl,
        coverUrl: (profile as { coverUrl?: string | null }).coverUrl ?? null,
        lookingFor: profile.lookingFor.split(",").filter(Boolean),
        interests: profile.interests.split(",").filter(Boolean),
        bodyType: profile.bodyType,
        hairColor: profile.hairColor,
        eyeColor: profile.eyeColor,
        height: profile.height,
        hasTattoos: profile.hasTattoos,
        hasPiercings: profile.hasPiercings,
        plan,
        zodiacSign: zodiac.sign,
        zodiacEmoji: zodiac.emoji,
        completeness,
        smoking: profile.smoking,
        alcohol: profile.alcohol,
        sport: profile.sport,
        dayMode: profile.dayMode,
        languages: profile.languages.split(",").filter(Boolean),
        isVerified: profile.isVerified,
        matchCount,
        likeCount,
      }}
      photos={photos.map((p) => ({ id: p.id, url: p.url, isMain: p.isMain, order: p.order }))}
    />
  );
}
