import { auth } from "@/auth";
import { db, withRetry } from "@/lib/db";
import { redirect } from "next/navigation";
import { ProfileClient } from "./ProfileClient";
import { getZodiac, resolvePlan, profileCompleteness } from "@/lib/profile-utils";
import { UserPlus, Sparkles } from "lucide-react";
import Link from "next/link";

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <div className="flex-1">
        <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center gap-6">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center text-3xl"
            style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.3)" }}
          >
            👤
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Создай свой профиль</h1>
            <p className="text-gray-400 text-sm leading-relaxed">
              Зарегистрируйся и заполни анкету —<br />тебя найдут те, кто ищет именно тебя
            </p>
          </div>
          <ul className="w-full max-w-xs space-y-2 text-left">
            {["Загрузи до 6 фото", "Укажи интересы и предпочтения", "Получай мэтчи и общайся"].map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-sm text-gray-300">
                <Sparkles size={13} className="text-fuchsia-400 shrink-0" />
                {p}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2.5 w-full max-w-xs">
            <Link
              href="/register"
              className="vm-gradient-btn w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <UserPlus size={16} />
              Создать аккаунт
            </Link>
            <Link
              href="/login"
              className="w-full py-3 rounded-2xl text-gray-400 text-sm font-medium text-center transition-colors hover:text-white"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
            >
              Уже есть аккаунт
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const userId = session.user.id;

  const [user, photos, matchCount, likeCount, receivedGifts, coinBalance, verificationRequest] = await withRetry(() => Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: {
        subscription: { select: { plan: true, isActive: true, endDate: true } },
        profile: {
          select: {
            displayName: true, username: true, bio: true, birthDate: true,
            city: true, country: true, avatarUrl: true,
            bodyType: true, hairColor: true, eyeColor: true, height: true,
            hasTattoos: true, hasPiercings: true, isVerified: true, verifyStatus: true,
            smoking: true, alcohol: true, sport: true, languages: true,
            dayMode: true, lookingFor: true, interests: true, isOnline: true,
            coverUrl: true,
            occupation: true, hasChildren: true, wantsChildren: true,
            education: true, relationship: true, profession: true,
            videoUrl: true,
          },
        },
      },
    }),
    db.photo.findMany({ where: { userId }, orderBy: { order: "asc" } }),
    db.match.count({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
    }),
    db.like.count({ where: { toUserId: userId } }),
    db.userGift.findMany({
      where: { receiverId: userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true, createdAt: true, message: true, matchId: true,
        gift: { select: { name: true, slug: true, emoji: true, imageUrl: true } },
        sender: { select: { id: true, profile: { select: { displayName: true, avatarUrl: true } } } },
      },
    }),
    db.coinBalance.findUnique({ where: { userId }, select: { balance: true } }),
    db.verificationRequest.findUnique({ where: { userId }, select: { status: true } }),
  ]));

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
        coverUrl: profile.coverUrl ?? null,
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
        verifyStatus: profile.verifyStatus as "NONE" | "PENDING" | "APPROVED" | "REJECTED" | "PENDING_REVIEW" | "MANUAL_REVIEW",
        vrStatus: (verificationRequest?.status ?? "NONE") as "NONE" | "PENDING" | "APPROVED" | "REJECTED",
        matchCount,
        likeCount,
        occupation: profile.occupation,
        profession: profile.profession,
        hasChildren: profile.hasChildren,
        wantsChildren: profile.wantsChildren,
        education: profile.education,
        relationship: profile.relationship,
        videoUrl: profile.videoUrl ?? null,
      }}
      photos={photos.map((p) => ({ id: p.id, url: p.url, isMain: p.isMain, order: p.order }))}
      receivedGifts={receivedGifts.map((g) => ({ ...g, createdAt: g.createdAt.toISOString() }))}
      coinBalance={coinBalance?.balance ?? 0}
    />
  );
}
