import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { FeedClient } from "@/components/feed/FeedClient";

export default async function FeedPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const profile = await db.profile.findUnique({ where: { userId } });
  if (!profile) redirect("/onboarding");

  // Already liked
  const alreadyLiked = await db.like.findMany({ where: { fromUserId: userId }, select: { toUserId: true } });
  const excludeIds = new Set([userId, ...alreadyLiked.map((l) => l.toUserId)]);

  const now = new Date();
  const maxBirth = new Date(now.getFullYear() - 18, now.getMonth(), now.getDate());
  const minBirth = new Date(now.getFullYear() - 61, now.getMonth(), now.getDate());

  const profiles = await db.profile.findMany({
    where: { userId: { notIn: [...excludeIds] }, birthDate: { gte: minBirth, lte: maxBirth } },
    take: 20,
    orderBy: { createdAt: "desc" },
  });

  const cards = profiles.map((p) => {
    const age = Math.floor((Date.now() - new Date(p.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25));
    let score = 0;
    if (profile.prefGender.split(",").includes(p.gender)) score += 30;
    if (profile.prefBodyTypes.split(",").includes(p.bodyType ?? "")) score += 20;
    if (age >= profile.prefAgeMin && age <= profile.prefAgeMax) score += 20;
    const myInterests = profile.interests.split(",");
    const theirInterests = p.interests.split(",");
    const common = myInterests.filter((i) => i && theirInterests.includes(i));
    score += Math.min(common.length * 5, 30);
    return {
      userId: p.userId,
      displayName: p.displayName,
      username: p.username,
      age,
      city: p.city,
      gender: p.gender,
      bodyType: p.bodyType,
      hairColor: p.hairColor,
      eyeColor: p.eyeColor,
      hasTattoos: p.hasTattoos,
      hasPiercings: p.hasPiercings,
      bio: p.bio,
      avatarUrl: p.avatarUrl,
      interests: p.interests.split(",").filter(Boolean),
      lookingFor: p.lookingFor.split(",").filter(Boolean),
      matchScore: Math.min(score, 100),
    };
  });

  cards.sort((a, b) => b.matchScore - a.matchScore);

  return <FeedClient initialCards={cards} />;
}
