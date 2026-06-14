import { auth } from "@/auth";
import { db } from "@/lib/db";
import { buildFeedCards, buildGuestFeedCards, type FeedFilters } from "@/lib/feed";
import { logError } from "@/lib/error-log";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await auth();

  const { searchParams } = req.nextUrl;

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

  try {
    // Guest — no personalisation, just show profiles
    if (!session?.user?.id) {
      const cards = await buildGuestFeedCards();
      return NextResponse.json({ cards });
    }

    const userId = session.user.id;
    const myProfile = await db.profile.findUnique({
      where: { userId },
      select: {
        userId: true, interests: true,
        prefGender: true, prefBodyTypes: true, prefHairColors: true,
        prefAgeMin: true, prefAgeMax: true,
      },
    });
    if (!myProfile) return NextResponse.json({ cards: [] });

    const cards = await buildFeedCards(userId, myProfile, filters);
    return NextResponse.json({ cards });
  } catch (e) {
    const err = e as Error;
    const userId = session?.user?.id;
    await logError({ message: err.message, stack: err.stack, route: "/api/feed", userId, statusCode: 500 });
    return NextResponse.json({ cards: [] });
  }
}
