"use client";

import { useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import {
  Heart, MessageCircle, Star, X, Loader2,
  Flame, MapPin, ChevronLeft, ChevronRight, User,
} from "lucide-react";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { PlanBadge } from "@/components/shared/PlanBadge";
import { resolvePlan } from "@/lib/profile-utils";
import { respondToLike } from "@/server/actions/likes";
import { useMatchCelebration } from "@/contexts/MatchCelebrationContext";

// ── Types ─────────────────────────────────────────────────────────────────────

export type IncomingLike = {
  id: string;
  isSuperLike: boolean;
  createdAt: Date | string;
  from: {
    id: string;
    profile: {
      displayName: string;
      avatarUrl: string | null;
      birthDate: Date | string | null;
      city: string | null;
      isVerified: boolean;
      bio: string | null;
      interests: string[];
      lookingFor: string[];
      height: number | null;
      bodyType: string | null;
      smoking: string | null;
      alcohol: string | null;
    } | null;
    photos: { url: string; isMain: boolean; order: number }[];
    subscription: { plan: string; isActive: boolean; endDate: Date | null } | null;
  };
};

export type MatchItem = {
  id: string;
  createdAt: Date | string;
  userAId: string;
  userBId: string;
  userA: {
    id: string;
    email: string;
    profile: { displayName: string; avatarUrl: string | null; isOnline: boolean; isVerified: boolean } | null;
    subscription: { plan: string; isActive: boolean; endDate: Date | null } | null;
  };
  userB: {
    id: string;
    email: string;
    profile: { displayName: string; avatarUrl: string | null; isOnline: boolean; isVerified: boolean } | null;
    subscription: { plan: string; isActive: boolean; endDate: Date | null } | null;
  };
  messages: { content: string; senderId: string; createdAt: Date | string; isRead: boolean }[];
  _count: { messages: number };
};

type Props = {
  userId: string;
  initialLikes: IncomingLike[];
  matches: MatchItem[];
};

function calcAge(birthDate: Date | string | null): number | null {
  if (!birthDate) return null;
  return Math.floor((Date.now() - new Date(birthDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
}

const LF_LABELS: Record<string, string> = {
  chat: "Общение", flirt: "Флирт", sex: "Секс",
  relationship: "Отношения", friendship: "Дружба",
  Общение: "Общение", Флирт: "Флирт", Секс: "Секс",
  Отношения: "Отношения", Дружба: "Дружба",
};

// ── Likes fullscreen panel ────────────────────────────────────────────────────

function LikesPanel({
  likes,
  initialIndex,
  onClose,
  onRespond,
  actingOn,
}: {
  likes: IncomingLike[];
  initialIndex: number;
  onClose: () => void;
  onRespond: (id: string, action: "accept" | "decline") => void;
  actingOn: string | null;
}) {
  const [idx, setIdx] = useState(Math.min(initialIndex, likes.length - 1));
  const [photoIdx, setPhotoIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);

  const current = likes[idx];

  const goPrev = () => {
    if (idx === 0) return;
    setSlideDir(-1);
    setPhotoIdx(0);
    setIdx(i => i - 1);
  };
  const goNext = () => {
    if (idx === likes.length - 1) return;
    setSlideDir(1);
    setPhotoIdx(0);
    setIdx(i => i + 1);
  };

  const handleAction = (action: "accept" | "decline") => {
    if (!current) return;
    // Advance to next card (or close) before the async action
    if (idx < likes.length - 1) {
      setSlideDir(1);
      setPhotoIdx(0);
      setIdx(i => i + 1);
    } else if (idx > 0) {
      setSlideDir(-1);
      setPhotoIdx(0);
      setIdx(i => i - 1);
    } else {
      onClose();
    }
    onRespond(current.id, action);
  };

  if (!current) return null;

  const p = current.from.profile;
  const age = calcAge(p?.birthDate ?? null);
  const plan = resolvePlan(
    current.from.subscription
      ? { plan: current.from.subscription.plan, isActive: current.from.subscription.isActive, endDate: current.from.subscription.endDate }
      : null
  );

  const allPhotos = current.from.photos.length > 0
    ? current.from.photos.map(ph => ph.url)
    : p?.avatarUrl ? [p.avatarUrl] : [];
  const photoUrl = allPhotos[photoIdx] ?? p?.avatarUrl ?? null;

  const interests = p?.interests?.slice(0, 6) ?? [];
  const lookingFor = p?.lookingFor?.slice(0, 3) ?? [];

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  return createPortal((
    <>
      {/* Rendered on document.body — bypasses all stacking context issues */}
      <motion.div
        className="fixed inset-0 flex items-center justify-center p-4"
        style={{ zIndex: 9998, background: "rgba(0,0,0,0.87)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="relative w-full max-w-sm"
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: "spring", damping: 24, stiffness: 300 }}
          onClick={e => e.stopPropagation()}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ x: slideDir * 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: slideDir * -60, opacity: 0 }}
              transition={{ type: "spring", damping: 22, stiffness: 300 }}
              className="rounded-3xl overflow-hidden flex flex-col"
              style={{
                background: "#0D0D1A",
                border: current.isSuperLike
                  ? "1px solid rgba(250,204,21,0.45)"
                  : "1px solid rgba(217,70,239,0.3)",
                boxShadow: current.isSuperLike
                  ? "0 0 60px rgba(250,204,21,0.2), 0 20px 60px rgba(0,0,0,0.8)"
                  : "0 0 60px rgba(217,70,239,0.2), 0 20px 60px rgba(0,0,0,0.8)",
                maxHeight: "calc(100dvh - 2rem)",
              }}
            >
              {/* Photo */}
              <div className="relative w-full shrink-0 overflow-hidden" style={{ aspectRatio: "3/4", maxHeight: "55dvh" }}>
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrl} alt={p?.displayName ?? ""} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.2),rgba(139,92,246,0.2))" }}>
                    <User size={48} className="text-fuchsia-400/40" />
                  </div>
                )}

                {/* Photo tap zones — z-10, cover full height */}
                {allPhotos.length > 1 && (
                  <>
                    <button
                      aria-label="Предыдущее фото"
                      className="absolute inset-y-0 left-0 w-1/2 z-10"
                      onClick={() => setPhotoIdx(i => Math.max(0, i - 1))}
                    />
                    <button
                      aria-label="Следующее фото"
                      className="absolute inset-y-0 right-0 w-1/2 z-10"
                      onClick={() => setPhotoIdx(i => Math.min(allPhotos.length - 1, i + 1))}
                    />
                  </>
                )}

                {/* Photo dots — z-30, above tap zones so they're clickable */}
                {allPhotos.length > 1 && (
                  <div className="absolute top-3 left-0 right-0 flex justify-center gap-1.5 z-30">
                    {allPhotos.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setPhotoIdx(i)}
                        className="h-1 rounded-full transition-all"
                        style={{ width: i === photoIdx ? 20 : 6, background: i === photoIdx ? "#fff" : "rgba(255,255,255,0.4)" }}
                      />
                    ))}
                  </div>
                )}

                {/* Top bar */}
                <div className="absolute top-0 left-0 right-0 p-3 flex items-center justify-between z-20">
                  <button onClick={onClose}
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}>
                    <X size={14} className="text-white" />
                  </button>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-white"
                    style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}>
                    <Heart size={10} fill="currentColor" className="text-fuchsia-400" />
                    {idx + 1} / {likes.length}
                  </div>
                </div>

                {/* Prev / Next arrows */}
                {idx > 0 && (
                  <button onClick={goPrev} className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }}>
                    <ChevronLeft size={16} className="text-white" />
                  </button>
                )}
                {idx < likes.length - 1 && (
                  <button onClick={goNext} className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(6px)" }}>
                    <ChevronRight size={16} className="text-white" />
                  </button>
                )}

                {/* Name overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-4 pt-12 z-20 pointer-events-none"
                  style={{ background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 60%, transparent 100%)" }}>
                  <div className="flex items-end gap-2 flex-wrap">
                    <h2 className="text-white text-xl font-bold leading-none">
                      {p?.displayName ?? "Пользователь"}{age ? `, ${age}` : ""}
                    </h2>
                    {p?.isVerified && <VerifiedBadge />}
                    {(plan === "PLUS" || plan === "VIP") && <PlanBadge plan={plan} size="sm" />}
                    {current.isSuperLike && (
                      <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold text-yellow-300 ml-auto pointer-events-auto"
                        style={{ background: "rgba(250,204,21,0.2)", border: "1px solid rgba(250,204,21,0.5)" }}>
                        <Star size={8} fill="currentColor" /> SuperLike
                      </span>
                    )}
                  </div>
                  {p?.city && (
                    <p className="flex items-center gap-1 text-gray-300 text-xs mt-1">
                      <MapPin size={10} /> {p.city}
                    </p>
                  )}
                </div>
              </div>

              {/* Info */}
              <div className="px-4 py-3 overflow-y-auto space-y-3">
                {p?.bio && (
                  <p className="text-gray-300 text-sm leading-relaxed line-clamp-3">{p.bio}</p>
                )}

                {lookingFor.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {lookingFor.map(lf => (
                      <span key={lf} className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                        style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.4)", color: "#e879f9" }}>
                        {LF_LABELS[lf] ?? lf}
                      </span>
                    ))}
                  </div>
                )}

                {interests.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {interests.map(tag => (
                      <span key={tag} className="px-2.5 py-1 rounded-full text-[11px]"
                        style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#d1d5db" }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {(p?.height || p?.bodyType) && (
                  <div className="flex gap-3 text-xs text-gray-500">
                    {p?.height && <span>{p.height} см</span>}
                    {p?.bodyType && <span>{p.bodyType}</span>}
                  </div>
                )}

                <Link href={`/users/${current.from.id}`} onClick={onClose}
                  className="flex items-center gap-1 text-xs text-fuchsia-400 font-medium hover:text-fuchsia-300 transition-colors">
                  <User size={11} /> Смотреть полный профиль
                </Link>
              </div>

              {/* Buttons */}
              <div className="px-4 pb-5 pt-2 flex gap-3 shrink-0">
                <motion.button
                  disabled={actingOn === current.id}
                  onClick={() => handleAction("decline")}
                  whileTap={{ scale: 0.93 }}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold text-sm disabled:opacity-50"
                  style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171" }}
                >
                  {actingOn === current.id
                    ? <Loader2 size={16} className="animate-spin" />
                    : <X size={18} />}
                  Пропустить
                </motion.button>
                <motion.button
                  disabled={actingOn === current.id}
                  onClick={() => handleAction("accept")}
                  whileTap={{ scale: 0.93 }}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm text-white disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)", boxShadow: "0 4px 20px rgba(217,70,239,0.45)" }}
                >
                  {actingOn === current.id
                    ? <Loader2 size={16} className="animate-spin" />
                    : <Heart size={18} fill="currentColor" />}
                  Лайкнуть
                </motion.button>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </>
  ), document.body);
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function MatchesClient({ userId, initialLikes, matches }: Props) {
  const searchParams = useSearchParams();
  const { show: showCelebration } = useMatchCelebration();

  const [likes, setLikes] = useState<IncomingLike[]>(initialLikes);
  const [actingOn, setActingOn] = useState<string | null>(null);

  const tabParam  = searchParams.get("tab");
  const fromParam = searchParams.get("from");

  const initialIdx = fromParam
    ? Math.max(0, likes.findIndex(l => l.from.id === fromParam))
    : 0;

  const [panelOpen, setPanelOpen]   = useState(tabParam === "likes" && likes.length > 0);
  const [panelIndex, setPanelIndex] = useState(initialIdx);

  const openPanel = (idx = 0) => { setPanelIndex(idx); setPanelOpen(true); };

  const handleRespond = useCallback(
    async (likeId: string, action: "accept" | "decline") => {
      setActingOn(likeId);
      try {
        const result = await respondToLike(likeId, action);
        setLikes(prev => {
          const next = prev.filter(l => l.id !== likeId);
          if (next.length === 0) setPanelOpen(false);
          return next;
        });
        if (result.type === "matched") {
          setPanelOpen(false);
          showCelebration({ matchId: result.matchId, partner: result.matchedUser });
        }
      } finally {
        setActingOn(null);
      }
    },
    [showCelebration]
  );

  const superLikeCount = likes.filter(l => l.isSuperLike).length;
  const hasLikes   = likes.length > 0;
  const hasMatches = matches.length > 0;

  return (
    <>
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <div className="max-w-md mx-auto px-4 pt-8 pb-24 sm:pb-8 space-y-4">

        {/* Header */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.25),rgba(139,92,246,0.25))", border: "1px solid rgba(217,70,239,0.3)" }}>
            <MessageCircle size={17} className="text-fuchsia-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white leading-none">Сообщения</h1>
            <p className="text-gray-600 text-[11px] mt-0.5">
              {hasMatches
                ? `${matches.length} ${matches.length === 1 ? "мэтч" : matches.length < 5 ? "мэтча" : "мэтчей"}`
                : "Пока пусто"}
            </p>
          </div>
        </div>

        {/* Likes banner */}
        {hasLikes && (
          <motion.button
            onClick={() => openPanel(0)}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-left"
            style={{
              background: "linear-gradient(135deg,rgba(217,70,239,0.12),rgba(139,92,246,0.08))",
              border: "1px solid rgba(217,70,239,0.35)",
            }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex -space-x-2 shrink-0">
              {likes.slice(0, 3).map((like) => (
                <div key={like.id}
                  className="w-9 h-9 rounded-full border-2 overflow-hidden shrink-0"
                  style={{ borderColor: "#0D0D1A" }}>
                  {like.from.profile?.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={like.from.profile.avatarUrl} alt={like.from.profile.displayName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold"
                      style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.4),rgba(139,92,246,0.4))", color: "#f0abfc" }}>
                      {like.from.profile?.displayName?.[0] ?? "?"}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white leading-none">
                {likes.length === 1
                  ? `${likes[0].from.profile?.displayName ?? "Кто-то"} лайкнул тебя`
                  : `${likes.length} ${likes.length < 5 ? "человека" : "человек"} лайкнули тебя`}
              </p>
              {superLikeCount > 0 && (
                <p className="text-[11px] text-yellow-400 mt-0.5 flex items-center gap-1">
                  <Star size={9} fill="currentColor" />
                  {superLikeCount} суперлайк{superLikeCount > 1 ? "а" : ""}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <span className="text-xs text-fuchsia-400 font-semibold">Смотреть</span>
              <Heart size={13} className="text-fuchsia-400" fill="currentColor" />
            </div>
          </motion.button>
        )}

        {/* Divider */}
        {hasLikes && hasMatches && (
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/5" />
            <span className="text-[10px] text-gray-600 uppercase tracking-widest font-medium">Чаты</span>
            <div className="flex-1 h-px bg-white/5" />
          </div>
        )}

        {/* Chat list or empty */}
        {!hasMatches ? (
          <div className="flex flex-col items-center text-center gap-4 py-16">
            <div className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: "rgba(217,70,239,0.1)", border: "1px solid rgba(217,70,239,0.2)" }}>
              <Flame size={26} className="text-fuchsia-400" />
            </div>
            <div>
              <p className="text-white font-semibold">Мэтчей пока нет</p>
              <p className="text-gray-500 text-sm mt-1">Лайкни кого-нибудь в ленте или ответь на входящий лайк</p>
            </div>
            <div className="flex flex-col gap-2 w-full max-w-[200px]">
              <Link href="/feed" className="vm-gradient-btn text-white text-sm font-semibold px-6 py-2.5 rounded-full text-center">
                В ленту
              </Link>
              {hasLikes && (
                <button onClick={() => openPanel(0)}
                  className="text-fuchsia-400 text-sm font-medium py-2 flex items-center justify-center gap-1.5">
                  <Heart size={13} fill="currentColor" />
                  Смотреть лайки ({likes.length})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            {matches.map((match) => {
              const isA      = match.userAId === userId;
              const other    = isA ? match.userB : match.userA;
              const op       = other.profile;
              const lastMsg  = match.messages[0];
              const unread   = match._count.messages;
              const plan     = resolvePlan(
                other.subscription
                  ? { plan: other.subscription.plan, isActive: other.subscription.isActive, endDate: other.subscription.endDate }
                  : null
              );

              return (
                <div key={match.id} className="relative">
                  <Link href={`/matches/${match.id}`}
                    className="vm-card rounded-2xl p-4 flex items-center gap-3 hover:border-fuchsia-500/20 transition-colors">
                    <div className="shrink-0" style={{ width: 52, height: 52 }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        <p className={`text-sm leading-none ${unread > 0 ? "text-white font-semibold" : "text-white font-medium"}`}>
                          {op?.displayName ?? other.email}
                        </p>
                        {op?.isVerified && <VerifiedBadge size="sm" />}
                        {(plan === "PLUS" || plan === "VIP") && <PlanBadge plan={plan} size="sm" />}
                      </div>
                      <p className={`text-xs truncate ${unread > 0 ? "text-gray-300" : "text-gray-500"}`}>
                        {lastMsg
                          ? (lastMsg.senderId === userId ? "Вы: " : "") + lastMsg.content
                          : "Напишите первым!"}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      {lastMsg && (
                        <span className="text-[10px] text-gray-600">
                          {new Date(lastMsg.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                      {unread > 0 ? (
                        <span className="min-w-[20px] h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white px-1"
                          style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
                          {unread > 9 ? "9+" : unread}
                        </span>
                      ) : (
                        <MessageCircle size={14} className="text-gray-600" />
                      )}
                    </div>
                  </Link>

                  {/* Avatar overlay */}
                  <Link href={`/users/${other.id}`} className="absolute left-4 top-1/2 -translate-y-1/2 z-10">
                    <div className="relative">
                      {op?.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={op.avatarUrl} alt={op.displayName}
                          className="rounded-full object-cover hover:ring-2 hover:ring-fuchsia-500/60 transition-all"
                          style={{ width: 52, height: 52 }} />
                      ) : (
                        <div className="rounded-full flex items-center justify-center text-lg font-bold"
                          style={{ width: 52, height: 52, background: "linear-gradient(135deg,rgba(217,70,239,0.3),rgba(139,92,246,0.3))", color: "#f0abfc" }}>
                          {op?.displayName?.[0]?.toUpperCase() ?? "?"}
                        </div>
                      )}
                      {op?.isOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-[#0A0A14]" />
                      )}
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>

    {/* Modal rendered OUTSIDE the scrollable div to avoid stacking context issues */}
    <AnimatePresence>
      {panelOpen && likes.length > 0 && (
        <LikesPanel
          likes={likes}
          initialIndex={panelIndex}
          onClose={() => setPanelOpen(false)}
          onRespond={handleRespond}
          actingOn={actingOn}
        />
      )}
    </AnimatePresence>
    </>
  );
}
