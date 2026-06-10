import { db } from "@/lib/db";
import { resolvePlan, isNewUser, type Plan } from "@/lib/profile-utils";
import type { Profile } from "@prisma/client";

export type FeedFilters = {
  genders?: string[];
  bodyTypes?: string[];
  hairColors?: string[];
  eyeColors?: string[];
  ageMin?: number;
  ageMax?: number;
  heightMin?: number;
  heightMax?: number;
  hasTattoos?: boolean | null;
  hasPiercings?: boolean | null;
};

export type FeedCardData = {
  userId: string;
  displayName: string;
  username: string;
  age: number;
  city: string | null;
  gender: string;
  bodyType: string | null;
  hairColor: string | null;
  eyeColor: string | null;
  hasTattoos: boolean;
  hasPiercings: boolean;
  bio: string | null;
  avatarUrl: string | null;
  interests: string[];
  lookingFor: string[];
  matchScore: number;
  // Social signals
  plan: Plan;
  isOnline: boolean;
  isNew: boolean;
  mutualInterests: number;
};

// Single source of truth for building feed cards.
// Used by both the feed page (SSR) and /api/feed (filter refetch).
export async function buildFeedCards(
  userId: string,
  myProfile: Profile,
  filters: FeedFilters
): Promise<FeedCardData[]> {
  const alreadyLiked = await db.like.findMany({
    where: { fromUserId: userId },
    select: { toUserId: true },
  });
  const excludeIds = new Set([userId, ...alreadyLiked.map((l) => l.toUserId)]);

  const ageMin = filters.ageMin ?? 18;
  const ageMax = filters.ageMax ?? 80;
  const now = new Date();
  const maxBirth = new Date(now.getFullYear() - ageMin, now.getMonth(), now.getDate());
  const minBirth = new Date(now.getFullYear() - ageMax - 1, now.getMonth(), now.getDate());

  const hasHeightFilter = filters.heightMin != null || filters.heightMax != null;

  const profiles = await db.profile.findMany({
    where: {
      userId: { notIn: [...excludeIds] },
      birthDate: { gte: minBirth, lte: maxBirth },
      ...(filters.genders?.length ? { gender: { in: filters.genders } } : {}),
      ...(filters.bodyTypes?.length ? { bodyType: { in: filters.bodyTypes } } : {}),
      ...(filters.hairColors?.length ? { hairColor: { in: filters.hairColors } } : {}),
      ...(filters.eyeColors?.length ? { eyeColor: { in: filters.eyeColors } } : {}),
      ...(hasHeightFilter ? { height: { gte: filters.heightMin ?? 0, lte: filters.heightMax ?? 999 } } : {}),
      ...(filters.hasTattoos != null ? { hasTattoos: filters.hasTattoos } : {}),
      ...(filters.hasPiercings != null ? { hasPiercings: filters.hasPiercings } : {}),
    },
    take: 20,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          createdAt: true,
          subscription: { select: { plan: true, isActive: true, endDate: true } },
        },
      },
    },
  });

  const myInterests = myProfile.interests.split(",").filter(Boolean);

  const cards = profiles.map((p) => {
    const age = Math.floor((Date.now() - new Date(p.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25));

    let score = 0;
    if (myProfile.prefGender.split(",").includes(p.gender)) score += 30;
    if (myProfile.prefBodyTypes.split(",").includes(p.bodyType ?? "")) score += 20;
    if (age >= myProfile.prefAgeMin && age <= myProfile.prefAgeMax) score += 20;
    const theirInterests = p.interests.split(",").filter(Boolean);
    const mutual = myInterests.filter((i) => theirInterests.includes(i));
    score += Math.min(mutual.length * 5, 30);

    const plan = resolvePlan(p.user.subscription);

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
      interests: theirInterests,
      lookingFor: p.lookingFor.split(",").filter(Boolean),
      matchScore: Math.min(score, 100),
      plan,
      isOnline: p.isOnline,
      isNew: isNewUser(p.user.createdAt),
      mutualInterests: mutual.length,
    };
  });

  // VIP/PLUS get a small priority boost in ordering, then sort by score.
  cards.sort((a, b) => {
    const aPrio = a.plan === "VIP" ? 2 : a.plan === "PLUS" ? 1 : 0;
    const bPrio = b.plan === "VIP" ? 2 : b.plan === "PLUS" ? 1 : 0;
    if (bPrio !== aPrio) return bPrio - aPrio;
    return b.matchScore - a.matchScore;
  });

  return cards;
}
