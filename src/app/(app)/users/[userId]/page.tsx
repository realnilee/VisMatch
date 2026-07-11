import { auth } from "@/auth";
import { db } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { PublicProfileView } from "@/components/shared/PublicProfileView";
import { getZodiac, resolvePlan, lastSeenLabel, isNewUser, isPopular, isEffectivelyOnline } from "@/lib/profile-utils";

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (userId === session.user.id) redirect("/profile");

  const [user, photos, likesReceived, match, blockRow, myBalance] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        createdAt: true,
        subscription: { select: { plan: true, isActive: true, endDate: true } },
        profile: {
          select: {
            displayName: true, username: true, bio: true, birthDate: true,
            city: true, country: true, avatarUrl: true, coverUrl: true,
            lookingFor: true, interests: true,
            bodyType: true, hairColor: true, eyeColor: true, height: true,
            hasTattoos: true, hasPiercings: true,
            isOnline: true, lastSeen: true, isVerified: true,
            smoking: true, alcohol: true, sport: true, languages: true, dayMode: true,
            occupation: true, profession: true, videoUrl: true,
            hasChildren: true, wantsChildren: true, education: true, relationship: true,
          },
        },
      },
    }),
    db.photo.findMany({
      where: { userId },
      orderBy: { order: "asc" },
      select: { id: true, url: true, isMain: true },
    }),
    db.like.count({ where: { toUserId: userId } }),
    db.match.findFirst({
      where: {
        OR: [
          { userAId: session.user.id, userBId: userId },
          { userAId: userId, userBId: session.user.id },
        ],
      },
      select: { id: true },
    }),
    db.blockedUser.findUnique({
      where: { blockerId_blockedId: { blockerId: session.user.id, blockedId: userId } },
      select: { blockerId: true },
    }),
    db.coinBalance.findUnique({ where: { userId: session.user.id }, select: { balance: true } }),
  ]);

  if (!user?.profile) notFound();
  const p = user.profile;

  // Record profile view (fire-and-forget — don't block render)
  db.profileView.upsert({
    where: { viewerId_viewedId: { viewerId: session.user.id, viewedId: userId } },
    create: { viewerId: session.user.id, viewedId: userId },
    update: { createdAt: new Date() },
  }).catch(() => {});

  const age = Math.floor(
    (Date.now() - new Date(p.birthDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25)
  );
  const zodiac = getZodiac(p.birthDate);
  const plan = resolvePlan(user.subscription);

  return (
    <PublicProfileView
      profile={{
        userId,
        displayName: p.displayName,
        username: p.username,
        age,
        city: p.city,
        country: p.country,
        bio: p.bio,
        avatarUrl: p.avatarUrl,
        coverUrl: (p as { coverUrl?: string | null }).coverUrl ?? null,
        lookingFor: p.lookingFor.split(",").filter(Boolean),
        interests: p.interests.split(",").filter(Boolean),
        bodyType: p.bodyType,
        hairColor: p.hairColor,
        eyeColor: p.eyeColor,
        height: p.height,
        hasTattoos: p.hasTattoos,
        hasPiercings: p.hasPiercings,
        smoking: p.smoking,
        alcohol: p.alcohol,
        sport: p.sport,
        dayMode: p.dayMode,
        languages: p.languages.split(",").filter(Boolean),
        plan,
        zodiacSign: zodiac.sign,
        zodiacEmoji: zodiac.emoji,
        isVerified: p.isVerified,
        isOnline: isEffectivelyOnline(p.isOnline, p.lastSeen),
        lastSeenLabel: lastSeenLabel(p.isOnline, p.lastSeen),
        isNew: isNewUser(user.createdAt),
        isPopular: isPopular(likesReceived),
        matchId: match?.id ?? null,
        occupation: p.occupation ?? null,
        profession: p.profession ?? null,
        videoUrl: p.videoUrl ?? null,
        hasChildren: p.hasChildren,
        wantsChildren: p.wantsChildren ?? null,
        education: p.education ?? null,
        relationship: p.relationship ?? null,
      }}
      photos={photos}
      currentUserId={session.user.id}
      isBlockedByMe={!!blockRow}
      initialCoinBalance={myBalance?.balance ?? 0}
    />
  );
}
