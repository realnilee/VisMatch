"use client";

import { motion, useMotionValue, useTransform, PanInfo } from "motion/react";
import { Heart, X, MapPin, Zap, Star, ExternalLink } from "lucide-react";
import Link from "next/link";
import { PlanBadge } from "@/components/shared/PlanBadge";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import type { Plan } from "@/lib/profile-utils";

export type FeedCard = {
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
  plan: Plan;
  isOnline: boolean;
  isNew: boolean;
  mutualInterests: number;
  isVerified: boolean;
};

type Props = {
  card: FeedCard;
  onLike: () => void;
  onSkip: () => void;
  onSuperLike?: () => void;
  isTop: boolean;
  index: number;
  exitDir?: "like" | "skip" | "super";
};

const LF_LABELS: Record<string, string> = {
  chat: "Общение", flirt: "Флирт", sex: "Секс",
  relationship: "Отношения", friendship: "Дружба",
  Общение: "Общение", Флирт: "Флирт", Секс: "Секс",
  Отношения: "Отношения", Дружба: "Дружба",
};

const SCORE_COLOR = (s: number) =>
  s >= 80 ? "#4ade80" : s >= 60 ? "#f0abfc" : "#9ca3af";

export function SwipeCard({ card, onLike, onSkip, onSuperLike, isTop, index, exitDir = "like" }: Props) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const likeOpacity = useTransform(x, [30, 110], [0, 1]);
  const skipOpacity = useTransform(x, [-110, -30], [1, 0]);
  const superOpacity = useTransform(y, [-110, -30], [1, 0]);
  const cardOpacity = useTransform(x, [-300, 0, 300], [0, 1, 0]);

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x > 100) onLike();
    else if (info.offset.x < -100) onSkip();
    else if (info.offset.y < -100) onSuperLike?.();
  }

  const scale = isTop ? 1 : Math.max(0.93 - index * 0.04, 0.85);
  const yOffset = isTop ? 0 : index * 14;

  const exitAnimation = isTop
    ? exitDir === "like"
      ? { x: 720, rotate: 24, transition: { type: "spring" as const, stiffness: 160, damping: 22, mass: 0.85 } }
      : exitDir === "skip"
      ? { x: -720, rotate: -24, transition: { type: "spring" as const, stiffness: 160, damping: 22, mass: 0.85 } }
      : { y: -720, scale: 0.82, opacity: 0, transition: { type: "spring" as const, stiffness: 200, damping: 28 } }
    : { opacity: 0, scale: 0.96, transition: { duration: 0.15 } };

  if (!isTop) {
    return (
      <motion.div
        className="absolute inset-0 rounded-3xl"
        style={{
          transform: `scale(${scale}) translateY(${yOffset}px)`,
          zIndex: 10 - index,
          background: "rgba(19,19,31,0.85)",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
        exit={{ opacity: 0, transition: { duration: 0.12 } }}
      />
    );
  }

  const initials = card.displayName[0]?.toUpperCase() ?? "?";
  const hue = (card.userId.charCodeAt(0) * 37 + card.userId.charCodeAt(1) * 13) % 360;

  return (
    <motion.div
      role="article"
      aria-label={`Профиль ${card.displayName}, ${card.age} лет`}
      className="absolute inset-0 rounded-3xl overflow-hidden cursor-grab active:cursor-grabbing select-none"
      style={{ x, y, rotate, opacity: cardOpacity, zIndex: 20 }}
      initial={{ scale: 0.94, y: 18 }}
      animate={{ scale: 1, y: 0, transition: { type: "spring", stiffness: 280, damping: 26 } }}
      drag
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.85}
      dragMomentum={false}
      onDragEnd={handleDragEnd}
      whileTap={{ scale: 0.98 }}
      exit={exitAnimation}
    >
      {/* Background */}
      <div className="absolute inset-0">
        {card.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.avatarUrl} alt={card.displayName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-7xl font-bold"
            style={{ background: `linear-gradient(135deg, hsl(${hue},45%,18%) 0%, hsl(${(hue+40)%360},35%,12%) 100%)` }}>
            <span style={{ color: `hsl(${hue},60%,75%)`, opacity: 0.4 }}>{initials}</span>
          </div>
        )}
        {/* Gradient overlay */}
        <div className="absolute inset-0" style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.4) 45%, rgba(0,0,0,0.05) 75%, transparent 100%)"
        }} />
        {/* Top vignette */}
        <div className="absolute inset-0" style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, transparent 30%)"
        }} />
      </div>

      {/* Match score */}
      <div className="absolute top-4 left-4">
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-sm"
          style={{
            background: "rgba(0,0,0,0.5)",
            border: `1px solid ${SCORE_COLOR(card.matchScore)}40`,
            color: SCORE_COLOR(card.matchScore),
          }}>
          <Zap size={11} />
          {card.matchScore}% совпадение
        </div>
      </div>

      {/* Status signals — top right */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-1.5">
        {card.isVerified && <VerifiedBadge size="sm" />}
        {card.plan !== "FREE" && <PlanBadge plan={card.plan} size="md" />}
        {card.isOnline && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-sm text-xs text-gray-200"
            style={{ background: "rgba(0,0,0,0.45)", border: "1px solid rgba(74,222,128,0.3)" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 vm-online-dot" />
            онлайн
          </div>
        )}
        {!card.isOnline && card.isNew && (
          <div className="px-2.5 py-1 rounded-full backdrop-blur-sm text-[11px] font-medium"
            style={{ background: "rgba(0,0,0,0.45)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80" }}>
            ✦ Новый
          </div>
        )}
      </div>

      {/* LIKE stamp */}
      <motion.div className="absolute top-12 left-5 rotate-[-22deg] pointer-events-none"
        style={{ opacity: likeOpacity }}>
        <div className="px-4 py-1.5 rounded-xl text-2xl font-black tracking-widest text-green-400"
          style={{ border: "3px solid #4ade80", textShadow: "0 0 20px rgba(74,222,128,0.8)", boxShadow: "0 0 20px rgba(74,222,128,0.3)" }}>
          ЛАЙК
        </div>
      </motion.div>

      {/* SKIP stamp */}
      <motion.div className="absolute top-12 right-5 rotate-[22deg] pointer-events-none"
        style={{ opacity: skipOpacity }}>
        <div className="px-4 py-1.5 rounded-xl text-2xl font-black tracking-widest text-red-400"
          style={{ border: "3px solid #f87171", textShadow: "0 0 20px rgba(248,113,113,0.8)", boxShadow: "0 0 20px rgba(248,113,113,0.3)" }}>
          ПРОПУСК
        </div>
      </motion.div>

      {/* SUPER stamp */}
      <motion.div className="absolute top-16 left-1/2 -translate-x-1/2 pointer-events-none"
        style={{ opacity: superOpacity }}>
        <div className="px-4 py-1.5 rounded-xl text-2xl font-black tracking-widest text-yellow-400"
          style={{ border: "3px solid #facc15", textShadow: "0 0 20px rgba(250,204,21,0.8)" }}>
          СУПЕР ⭐
        </div>
      </motion.div>

      {/* Info */}
      <div className="absolute bottom-0 left-0 right-0 p-5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-white leading-tight tracking-tight">
              {card.displayName}, {card.age}
            </h2>
            {card.city && (
              <p className="text-gray-300 text-sm flex items-center gap-1 mt-0.5">
                <MapPin size={12} className="opacity-70" /> {card.city}
              </p>
            )}
            {card.mutualInterests > 0 && (
              <p className="text-fuchsia-300 text-xs mt-1 font-medium">
                ✦ {card.mutualInterests} общих {card.mutualInterests === 1 ? "интерес" : card.mutualInterests < 5 ? "интереса" : "интересов"}
              </p>
            )}
          </div>
          <Link
            href={`/users/${card.userId}`}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all hover:bg-white/10 active:scale-90 mt-1"
            style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}
            title="Открыть профиль"
          >
            <ExternalLink size={14} className="text-gray-300" />
          </Link>
        </div>

        {/* Tags */}
        {card.lookingFor.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {card.lookingFor.slice(0, 3).map((lf) => (
              <span key={lf} className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                style={{ background: "rgba(217,70,239,0.25)", border: "1px solid rgba(217,70,239,0.45)", color: "#f0abfc" }}>
                {LF_LABELS[lf] ?? lf}
              </span>
            ))}
            {card.interests.slice(0, 2).map((int) => (
              <span key={int} className="px-2.5 py-0.5 rounded-full text-[11px]"
                style={{ background: "rgba(255,255,255,0.1)", color: "#d1d5db" }}>
                {int}
              </span>
            ))}
          </div>
        )}

        {card.bio && (
          <p className="text-gray-300 text-xs leading-relaxed line-clamp-2 opacity-80">{card.bio}</p>
        )}

        {/* Action buttons */}
        <div className="flex gap-3 justify-center pt-1">
          <motion.button onClick={onSkip}
            whileHover={{ scale: 1.12, boxShadow: "0 0 20px rgba(248,113,113,0.3)" }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{ background: "rgba(248,113,113,0.12)", border: "1.5px solid rgba(248,113,113,0.5)" }}
            aria-label="Пропустить">
            <X size={22} className="text-red-400" />
          </motion.button>
          {onSuperLike && (
            <motion.button onClick={onSuperLike}
              whileHover={{ scale: 1.15, boxShadow: "0 0 20px rgba(250,204,21,0.3)" }}
              whileTap={{ scale: 0.88 }}
              transition={{ type: "spring", stiffness: 400, damping: 18 }}
              className="w-12 h-12 rounded-full flex items-center justify-center self-center"
              style={{ background: "rgba(250,204,21,0.12)", border: "1.5px solid rgba(250,204,21,0.4)" }}
              aria-label="Суперлайк">
              <Star size={18} className="text-yellow-400" />
            </motion.button>
          )}
          <motion.button onClick={onLike}
            whileHover={{ scale: 1.12, boxShadow: "0 0 20px rgba(217,70,239,0.4)" }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", border: "1.5px solid rgba(217,70,239,0.6)" }}
            aria-label="Лайк">
            <Heart size={22} className="text-fuchsia-400" />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
