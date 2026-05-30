import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;
  const { searchParams } = req.nextUrl;

  const bodyTypes = searchParams.get("bodyTypes")?.split(",").filter(Boolean) ?? [];
  const hairColors = searchParams.get("hairColors")?.split(",").filter(Boolean) ?? [];
  const eyeColors = searchParams.get("eyeColors")?.split(",").filter(Boolean) ?? [];
  const genders = searchParams.get("genders")?.split(",").filter(Boolean) ?? [];
  const ageMin = parseInt(searchParams.get("ageMin") ?? "18");
  const ageMax = parseInt(searchParams.get("ageMax") ?? "80");
  const heightMin = parseInt(searchParams.get("heightMin") ?? "0");
  const heightMax = parseInt(searchParams.get("heightMax") ?? "999");
  const hasTattoos = searchParams.get("hasTattoos");
  const hasPiercings = searchParams.get("hasPiercings");

  // Already liked or skipped (liked)
  const alreadyLiked = await db.like.findMany({
    where: { fromUserId: userId },
    select: { toUserId: true },
  });
  const excludeIds = new Set([userId, ...alreadyLiked.map((l) => l.toUserId)]);

  // Age boundaries
  const now = new Date();
  const maxBirth = new Date(now.getFullYear() - ageMin, now.getMonth(), now.getDate());
  const minBirth = new Date(now.getFullYear() - ageMax - 1, now.getMonth(), now.getDate());

  const profiles = await db.profile.findMany({
    where: {
      userId: { notIn: [...excludeIds] },
      birthDate: { gte: minBirth, lte: maxBirth },
      ...(genders.length ? { gender: { in: genders } } : {}),
      ...(bodyTypes.length ? { bodyType: { in: bodyTypes } } : {}),
      ...(hairColors.length ? { hairColor: { in: hairColors } } : {}),
      ...(eyeColors.length ? { eyeColor: { in: eyeColors } } : {}),
      ...(searchParams.get("heightMin") || searchParams.get("heightMax") ? { height: { gte: heightMin, lte: heightMax } } : {}),
      ...(hasTattoos !== null ? { hasTattoos: hasTattoos === "true" } : {}),
      ...(hasPiercings !== null ? { hasPiercings: hasPiercings === "true" } : {}),
    },
    take: 20,
    orderBy: { createdAt: "desc" },
  });

  const myProfile = await db.profile.findUnique({ where: { userId } });

  const cards = profiles.map((p) => {
    const age = Math.floor((Date.now() - new Date(p.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25));

    // Match score
    let score = 0;
    if (myProfile) {
      if (myProfile.prefGender.split(",").includes(p.gender)) score += 30;
      if (myProfile.prefBodyTypes.split(",").includes(p.bodyType ?? "")) score += 20;
      if (age >= myProfile.prefAgeMin && age <= myProfile.prefAgeMax) score += 20;
      const myInterests = myProfile.interests.split(",");
      const theirInterests = p.interests.split(",");
      const common = myInterests.filter((i) => i && theirInterests.includes(i));
      score += Math.min(common.length * 5, 30);
    }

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

  // Sort by match score desc
  cards.sort((a, b) => b.matchScore - a.matchScore);

  return NextResponse.json({ cards });
}
