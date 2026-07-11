import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Heart, MessageCircle, UserPlus, Sparkles } from "lucide-react";
import Link from "next/link";
import { MatchesClient } from "./MatchesClient";

export default async function MatchesPage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center gap-6">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.2),rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.3)" }}
          >
            <Heart size={32} className="text-fuchsia-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Зарегистрируйтесь, чтобы получать мэтчи</h1>
            <p className="text-gray-400 text-sm leading-relaxed">Лайкайте анкеты в ленте — когда лайкнут в ответ,&nbsp;мэтч появится здесь</p>
          </div>
          <ul className="w-full max-w-xs space-y-2 text-left">
            {["Ставь лайки и получай мэтчи", "Суперлайки для особенных", "Реальный чат без ограничений"].map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-sm text-gray-300">
                <Sparkles size={13} className="text-fuchsia-400 shrink-0" />
                {p}
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2.5 w-full max-w-xs">
            <Link href="/register" className="vm-gradient-btn w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2">
              <UserPlus size={16} /> Зарегистрироваться
            </Link>
            <Link href="/login" className="w-full py-3 rounded-2xl text-gray-400 text-sm font-medium text-center"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              Уже есть аккаунт
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const userId = session.user.id;

  const [blockedByMe, blockedMe] = await Promise.all([
    db.blockedUser.findMany({ where: { blockerId: userId }, select: { blockedId: true } }),
    db.blockedUser.findMany({ where: { blockedId: userId }, select: { blockerId: true } }),
  ]);
  const hiddenUserIds = new Set([
    ...blockedByMe.map((b) => b.blockedId),
    ...blockedMe.map((b) => b.blockerId),
  ]);

  const [matches, incomingLikes] = await Promise.all([
    db.match.findMany({
      where: {
        OR: [{ userAId: userId }, { userBId: userId }],
        AND: [{ userA: { isBlocked: false } }, { userB: { isBlocked: false } }],
      },
      select: {
        id: true,
        createdAt: true,
        userAId: true,
        userBId: true,
        userA: {
          select: {
            id: true,
            email: true,
            profile: { select: { displayName: true, avatarUrl: true, lastSeen: true, isVerified: true } },
            subscription: { select: { plan: true, isActive: true, endDate: true } },
          },
        },
        userB: {
          select: {
            id: true,
            email: true,
            profile: { select: { displayName: true, avatarUrl: true, lastSeen: true, isVerified: true } },
            subscription: { select: { plan: true, isActive: true, endDate: true } },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { content: true, senderId: true, createdAt: true, isRead: true },
        },
        _count: {
          select: { messages: { where: { senderId: { not: userId }, isRead: false } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),

    // Only PENDING likes — DECLINED and ACCEPTED are hidden from inbox
    db.like.findMany({
      where: {
        toUserId: userId,
        status: "PENDING",
      },
      select: {
        id: true,
        isSuperLike: true,
        createdAt: true,
        from: {
          select: {
            id: true,
            profile: {
              select: {
                displayName: true, avatarUrl: true, birthDate: true, city: true,
                isVerified: true, bio: true, interests: true, lookingFor: true,
                height: true, bodyType: true, smoking: true, alcohol: true,
              },
            },
            photos: { select: { url: true, isMain: true, order: true }, orderBy: { order: "asc" }, take: 3 },
            subscription: { select: { plan: true, isActive: true, endDate: true } },
          },
        },
      },
      orderBy: [{ isSuperLike: "desc" }, { createdAt: "desc" }],
      take: 100,
    }),
  ]);

  // Consider online if lastSeen within last 2 minutes (heartbeat = 30s, allows 4 missed beats)
  const ONLINE_MS = 2 * 60 * 1000;
  const isRecentlySeen = (lastSeen: Date | null) =>
    !!lastSeen && Date.now() - new Date(lastSeen).getTime() < ONLINE_MS;

  const toProfile = (p: { displayName: string; avatarUrl: string | null; lastSeen: Date | null; isVerified: boolean } | null) =>
    p ? { displayName: p.displayName, avatarUrl: p.avatarUrl, isOnline: isRecentlySeen(p.lastSeen), isVerified: p.isVerified } : null;

  const filteredMatches = matches
    .filter((m) => {
      const otherId = m.userAId === userId ? m.userBId : m.userAId;
      return !hiddenUserIds.has(otherId);
    })
    .map((m) => ({
      ...m,
      userA: { ...m.userA, profile: toProfile(m.userA.profile) },
      userB: { ...m.userB, profile: toProfile(m.userB.profile) },
    }));
  const filteredLikes = incomingLikes
    .filter((l) => !hiddenUserIds.has(l.from.id))
    .map((l) => ({
      ...l,
      from: {
        ...l.from,
        profile: l.from.profile
          ? {
              ...l.from.profile,
              interests: (() => { try { return JSON.parse(l.from.profile.interests as unknown as string); } catch { return []; } })(),
              lookingFor: (() => { try { return JSON.parse((l.from.profile as unknown as { lookingFor: string }).lookingFor); } catch { return []; } })(),
            }
          : null,
      },
    }));

  const hasContent = filteredMatches.length > 0 || filteredLikes.length > 0;

  if (!hasContent) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        <div className="max-w-md mx-auto px-4 py-16 flex flex-col items-center text-center gap-6">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.2),rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.3)" }}
          >
            <MessageCircle size={32} className="text-fuchsia-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Пока пусто</h1>
            <p className="text-gray-400 text-sm">Лайкай в ленте — входящие лайки и мэтчи появятся здесь</p>
          </div>
          <Link href="/feed" className="vm-gradient-btn text-white text-sm font-semibold px-6 py-2.5 rounded-full">
            В ленту
          </Link>
        </div>
      </div>
    );
  }

  return (
    <MatchesClient
      userId={userId}
      initialLikes={filteredLikes}
      matches={filteredMatches}
    />
  );
}
