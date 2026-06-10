import { auth } from "@/auth";
import { db } from "@/lib/db";
import { buildFeedCards, type FeedFilters } from "@/lib/feed";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userId = session.user.id;
  const { searchParams } = req.nextUrl;

  const myProfile = await db.profile.findUnique({ where: { userId } });
  if (!myProfile) return NextResponse.json({ cards: [] });

  const hasTattoos = searchParams.get("hasTattoos");
  const hasPiercings = searchParams.get("hasPiercings");

  const filters: FeedFilters = {
    genders: searchParams.get("genders")?.split(",").filter(Boolean) ?? [],
    bodyTypes: searchParams.get("bodyTypes")?.split(",").filter(Boolean) ?? [],
    hairColors: searchParams.get("hairColors")?.split(",").filter(Boolean) ?? [],
    eyeColors: searchParams.get("eyeColors")?.split(",").filter(Boolean) ?? [],
    ageMin: searchParams.get("ageMin") ? parseInt(searchParams.get("ageMin")!) : undefined,
    ageMax: searchParams.get("ageMax") ? parseInt(searchParams.get("ageMax")!) : undefined,
    heightMin: searchParams.get("heightMin") ? parseInt(searchParams.get("heightMin")!) : undefined,
    heightMax: searchParams.get("heightMax") ? parseInt(searchParams.get("heightMax")!) : undefined,
    hasTattoos: hasTattoos !== null ? hasTattoos === "true" : null,
    hasPiercings: hasPiercings !== null ? hasPiercings === "true" : null,
  };

  const cards = await buildFeedCards(userId, myProfile, filters);
  return NextResponse.json({ cards });
}
