"use client";

import { motion, useMotionValue, useTransform, PanInfo } from "motion/react";
import { Heart, X, MapPin, Zap } from "lucide-react";
import Image from "next/image";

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
};

type Props = {
  card: FeedCard;
  onLike: () => void;
  onSkip: () => void;
  isTop: boolean;
  index: number;
};

const LOOKING_FOR_LABELS: Record<string, string> = {
  chat: "Общение",
  flirt: "Флирт",
  sex: "Секс",
  relationship: "Отношения",
};

export function SwipeCard({ card, onLike, onSkip, isTop, index }: Props) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const likeOpacity = useTransform(x, [20, 100], [0, 1]);
  const skipOpacity = useTransform(x, [-100, -20], [1, 0]);
  const cardOpacity = useTransform(x, [-300, 0, 300], [0, 1, 0]);

  function handleDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x > 100) onLike();
    else if (info.offset.x < -100) onSkip();
  }

  const scale = isTop ? 1 : Math.max(0.92 - index * 0.04, 0.84);
  const yOffset = isTop ? 0 : index * 12;

  if (!isTop) {
    return (
      <div
        className="absolute inset-0 rounded-3xl overflow-hidden"
        style={{
          transform: `scale(${scale}) translateY(${yOffset}px)`,
          zIndex: 10 - index,
          background: "rgba(19,19,31,0.9)",
          border: "1px solid rgba(255,255,255,0.07)",
        }}
      />
    );
  }

  return (
    <motion.div
      className="absolute inset-0 rounded-3xl overflow-hidden cursor-grab active:cursor-grabbing select-none"
      style={{ x, rotate, opacity: cardOpacity, zIndex: 20 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      whileTap={{ scale: 0.98 }}
    >
      {/* Background image / gradient */}
      <div className="absolute inset-0">
        {card.avatarUrl ? (
          <Image src={card.avatarUrl} alt={card.displayName} fill className="object-cover" />
        ) : (
          <div
            className="w-full h-full"
            style={{
              background: `linear-gradient(135deg, hsl(${(card.userId.charCodeAt(0) * 17) % 360}, 40%, 20%) 0%, #0A0A14 100%)`,
            }}
          />
        )}
        {/* Dark gradient overlay */}
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.3) 50%, transparent 100%)" }} />
      </div>

      {/* Match score badge */}
      <div className="absolute top-4 right-4 flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: "rgba(217,70,239,0.25)", border: "1px solid rgba(217,70,239,0.5)", color: "#D946EF" }}>
        <Zap size={11} />
        {card.matchScore}% совпадение
      </div>

      {/* LIKE stamp */}
      <motion.div
        className="absolute top-10 left-6 rotate-[-20deg] text-green-400 text-3xl font-extrabold tracking-widest"
        style={{ opacity: likeOpacity, border: "3px solid #4ade80", borderRadius: 8, padding: "2px 10px", color: "#4ade80", textShadow: "0 0 20px rgba(74,222,128,0.6)" }}
      >
        ЛАЙК
      </motion.div>

      {/* SKIP stamp */}
      <motion.div
        className="absolute top-10 right-6 rotate-[20deg] text-3xl font-extrabold tracking-widest"
        style={{ opacity: skipOpacity, border: "3px solid #f87171", borderRadius: 8, padding: "2px 10px", color: "#f87171", textShadow: "0 0 20px rgba(248,113,113,0.6)" }}
      >
        ПРОПУСК
      </motion.div>

      {/* Info overlay */}
      <div className="absolute bottom-0 left-0 right-0 p-5 space-y-2">
        <div className="flex items-end gap-3">
          <div>
            <h2 className="text-2xl font-bold text-white leading-tight">{card.displayName}, {card.age}</h2>
            {card.city && (
              <p className="text-gray-300 text-sm flex items-center gap-1 mt-0.5">
                <MapPin size={12} />
                {card.city}
              </p>
            )}
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5">
          {card.lookingFor.map((lf) => (
            <span key={lf} className="px-2 py-0.5 rounded-full text-[11px] font-medium" style={{ background: "rgba(217,70,239,0.2)", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}>
              {LOOKING_FOR_LABELS[lf] ?? lf}
            </span>
          ))}
          {card.bodyType && (
            <span className="px-2 py-0.5 rounded-full text-[11px]" style={{ background: "rgba(255,255,255,0.08)", color: "#9ca3af" }}>
              {card.bodyType}
            </span>
          )}
          {card.hasTattoos && (
            <span className="px-2 py-0.5 rounded-full text-[11px]" style={{ background: "rgba(255,255,255,0.08)", color: "#9ca3af" }}>
              тату
            </span>
          )}
          {card.hasPiercings && (
            <span className="px-2 py-0.5 rounded-full text-[11px]" style={{ background: "rgba(255,255,255,0.08)", color: "#9ca3af" }}>
              пирсинг
            </span>
          )}
        </div>

        {card.bio && (
          <p className="text-gray-400 text-xs leading-relaxed line-clamp-2">{card.bio}</p>
        )}

        {/* Buttons */}
        <div className="flex gap-4 justify-center pt-2">
          <button
            onClick={onSkip}
            className="w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-90"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(248,113,113,0.4)" }}
          >
            <X size={24} className="text-red-400" />
          </button>
          <button
            onClick={onLike}
            className="w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-90"
            style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", border: "1px solid rgba(217,70,239,0.5)" }}
          >
            <Heart size={24} className="text-fuchsia-400" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
