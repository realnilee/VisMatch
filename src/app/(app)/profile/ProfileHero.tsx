"use client";

import { useRef, useState, useEffect } from "react";
import { motion } from "motion/react";
import { Camera, MapPin, Edit, Star, Zap, Share2 } from "lucide-react";
import { Avatar } from "@/components/shared/Avatar";
import { PlanBadge } from "@/components/shared/PlanBadge";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import type { Plan } from "@/lib/profile-utils";

type Props = {
  displayName: string;
  age: number;
  username: string;
  city: string | null;
  country: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  plan: Plan;
  isVerified: boolean;
  isOnline: boolean;
  zodiacEmoji: string;
  zodiacSign: string;
  completeness: number;
  onEditCover?: (file: File) => Promise<void>;
  onEditProfile?: () => void;
  /** false = own profile (editable), true = someone else's profile */
  readOnly?: boolean;
};

export function ProfileHero({
  displayName, age, username, city, country,
  avatarUrl, coverUrl, plan, isVerified, isOnline,
  zodiacEmoji, zodiacSign, completeness,
  onEditCover, onEditProfile, readOnly = false,
}: Props) {
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [coverLoading, setCoverLoading] = useState(false);

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !onEditCover) return;
    setCoverLoading(true);
    try { await onEditCover(file); } finally { setCoverLoading(false); }
    e.target.value = "";
  }

  const locationStr = [city, country === "RU" ? "Россия" : country].filter(Boolean).join(", ");

  return (
    /*
     * Hero is a self-contained premium card.
     * - rounded-3xl + overflow-hidden clips the cover image to the card corners.
     * - No explicit width here — the parent ProfileContainer controls max-width.
     */
    <div
      className="rounded-3xl"
      style={{
        background: "#0D0D1A",
        border: "1px solid rgba(255,255,255,0.07)",
        boxShadow: plan === "VIP"
          ? "0 0 40px rgba(245,158,11,0.12), 0 8px 32px rgba(0,0,0,0.6)"
          : "0 8px 32px rgba(0,0,0,0.5)",
      }}
    >
      {/* ── Cover — overflow-hidden + rounded-t-3xl clips image to card corners */}
      <div className="relative rounded-t-3xl overflow-hidden" style={{ height: "clamp(160px, 36vw, 260px)" }}>
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverUrl} alt="cover" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full"
            style={{ background: "linear-gradient(135deg, #1a0a2e 0%, #2d1060 50%, #0a0a14 100%)" }}>
            <div className="absolute inset-0"
              style={{
                backgroundImage: "radial-gradient(ellipse at 25% 60%, rgba(217,70,239,0.35) 0%, transparent 55%), radial-gradient(ellipse at 75% 25%, rgba(139,92,246,0.3) 0%, transparent 55%)",
              }}
            />
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "linear-gradient(to top, #0D0D1A 0%, rgba(13,13,26,0.5) 40%, transparent 70%)",
        }} />
        <div className="absolute inset-0 pointer-events-none" style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, transparent 25%)",
        }} />

        {/* Online badge — top left */}
        {isOnline && (
          <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
            style={{ background: "rgba(0,0,0,0.6)", border: "1px solid rgba(74,222,128,0.5)", color: "#4ade80", backdropFilter: "blur(8px)" }}>
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 vm-online-dot" />
            Онлайн
          </div>
        )}

        {/* Plan badge + edit cover — top right */}
        <div className="absolute top-3 right-3 flex items-center gap-2">
          {plan !== "FREE" && <PlanBadge plan={plan} size="md" />}
          {!readOnly && (
            <button
              onClick={() => coverInputRef.current?.click()}
              disabled={coverLoading}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all hover:bg-white/20 active:scale-90"
              style={{ background: "rgba(0,0,0,0.55)", border: "1px solid rgba(255,255,255,0.15)", backdropFilter: "blur(8px)" }}
              aria-label="Изменить обложку"
              title="Изменить обложку"
              suppressHydrationWarning
            >
              {coverLoading
                ? <div className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                : <Camera size={13} className="text-white" />}
            </button>
          )}
          <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
        </div>
      </div>

      {/* ── Avatar row — sits below cover, overlaps it by half the avatar height */}
      <div className="px-5 flex items-end justify-between" style={{ marginTop: -41 }}>
        <Avatar url={avatarUrl} name={displayName} size={76} plan={plan} />
        {!readOnly && (
          <div className="mb-1">
            <CompletenessRing value={completeness} />
          </div>
        )}
      </div>

      {/* ── Info ──────────────────────────────────────────────────────────── */}
      <div className="px-5 pb-5 pt-3">

        {/* Name + verified */}
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <h1 className="text-xl font-bold text-white leading-none">{displayName}, {age}</h1>
          {isVerified && <VerifiedBadge size="sm" />}
        </div>

        {/* Username + zodiac */}
        <p className="text-gray-500 text-sm">
          @{username} · {zodiacEmoji} {zodiacSign}
        </p>

        {/* Location */}
        {locationStr && (
          <p className="text-gray-400 text-sm flex items-center gap-1 mt-1">
            <MapPin size={11} className="shrink-0 opacity-60" />
            {locationStr}
          </p>
        )}

        {/* CTA buttons — own profile only */}
        {!readOnly && (
          <div className="flex gap-2 mt-4">
            <button
              onClick={onEditProfile}
              className="vm-btn-ghost flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium"
            >
              <Edit size={14} />
              Редактировать
            </button>
            <button
              className="vm-gradient-btn flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: `${displayName} на VisMatch`, url: window.location.href }).catch(() => {});
                } else {
                  navigator.clipboard.writeText(window.location.href).catch(() => {});
                }
              }}
            >
              <Share2 size={14} />
              Поделиться
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Completeness ring ─────────────────────────────────────────────────────────

function CompletenessRing({ value }: { value: number }) {
  const r = 20;
  const circ = 2 * Math.PI * r;
  const color = value >= 80 ? "#4ade80" : value >= 50 ? "#D946EF" : "#f59e0b";
  // Defer animation until after hydration — prevents SSR/CSR style mismatch on
  // motion.circle's strokeDashoffset which Framer Motion serializes differently
  // in server vs client contexts.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  return (
    <div className="flex flex-col items-center gap-0.5">
      <div className="relative w-12 h-12 flex items-center justify-center">
        <svg width="48" height="48" viewBox="0 0 48 48" className="-rotate-90">
          <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="3" />
          <motion.circle
            cx="24" cy="24" r={r}
            fill="none" stroke={color} strokeWidth="3" strokeLinecap="round"
            strokeDasharray={circ}
            initial={false}
            animate={{ strokeDashoffset: mounted ? circ - (value / 100) * circ : circ }}
            transition={{ duration: 1, ease: "easeOut", delay: 0.2 }}
            style={{ filter: `drop-shadow(0 0 3px ${color}88)` }}
          />
        </svg>
        <span className="absolute text-xs font-bold text-white">{value}%</span>
      </div>
      <span className="text-[10px] text-gray-600">профиль</span>
    </div>
  );
}

// ── Re-exported building blocks ───────────────────────────────────────────────

const INTEREST_ICONS: Record<string, string> = {
  "Спорт": "🏃", "Музыка": "🎵", "Кино": "🎬", "Путешествия": "✈️",
  "Игры": "🎮", "Кулинария": "🍳", "Чтение": "📚", "Танцы": "💃",
  "Фото": "📷", "Мода": "👗", "Природа": "🌿", "Фитнес": "💪",
  "Технологии": "💻", "Искусство": "🎨",
};

export function InterestGrid({ interests }: { interests: string[] }) {
  if (!interests.length) return null;
  return (
    <div className="vm-card rounded-2xl p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Интересы</p>
      <div className="flex flex-wrap gap-2">
        {interests.map((interest) => (
          <div key={interest}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <span className="text-sm leading-none">{INTEREST_ICONS[interest] ?? "✦"}</span>
            <span className="text-[12px] text-gray-300">{interest}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const LF_META: Record<string, { emoji: string; color: string }> = {
  "Общение":   { emoji: "💬", color: "rgba(96,165,250,0.15)"  },
  "Флирт":     { emoji: "🔥", color: "rgba(251,146,60,0.15)"  },
  "Секс":      { emoji: "💋", color: "rgba(248,113,113,0.15)" },
  "Отношения": { emoji: "❤️", color: "rgba(244,114,182,0.15)" },
  "Дружба":    { emoji: "🤝", color: "rgba(52,211,153,0.15)"  },
};

export function LookingForTags({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((lf) => {
        const meta = LF_META[lf];
        return (
          <span key={lf}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white"
            style={{ background: meta?.color ?? "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }}>
            {meta?.emoji ?? "✦"} {lf}
          </span>
        );
      })}
    </div>
  );
}

const LIFESTYLE_ICONS: Record<string, string> = {
  smoking: "🚬", alcohol: "🍷", sport: "💪", dayMode: "🌙",
};

export function LifestyleRow({ smoking, alcohol, sport, dayMode }: {
  smoking: string | null; alcohol: string | null; sport: string | null; dayMode: string | null;
}) {
  const items = [
    smoking  ? { key: "smoking",  label: "Курение",  val: smoking  } : null,
    alcohol  ? { key: "alcohol",  label: "Алкоголь", val: alcohol  } : null,
    sport    ? { key: "sport",    label: "Спорт",    val: sport    } : null,
    dayMode  ? { key: "dayMode",  label: "Режим",    val: dayMode  } : null,
  ].filter(Boolean) as { key: string; label: string; val: string }[];
  if (!items.length) return null;
  return (
    <div className="vm-card rounded-2xl p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Образ жизни</p>
      <div className="grid grid-cols-2 gap-3">
        {items.map(({ key, label, val }) => (
          <div key={key} className="flex items-center gap-2">
            <span className="text-base">{LIFESTYLE_ICONS[key]}</span>
            <div>
              <p className="text-[11px] text-gray-500">{label}</p>
              <p className="text-sm text-white font-medium">{val}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const EDUCATION_LABELS: Record<string, string> = {
  School: "Школа", College: "Колледж", Bachelor: "Бакалавр",
  Master: "Магистр", PhD: "PhD / Кандидат", Other: "Другое",
};

export function AboutMeRow({
  hasChildren, wantsChildren, education, relationship, occupation, profession,
}: {
  hasChildren: boolean;
  wantsChildren: string | null;
  education: string | null;
  relationship: string | null;
  occupation: string | null;
  profession?: string | null;
}) {
  const items = [
    education    ? { icon: "🎓", label: "Образование",    val: EDUCATION_LABELS[education] ?? education } : null,
    occupation   ? { icon: "💼", label: "Работа",          val: occupation   } : null,
    profession   ? { icon: "🔬", label: "Специальность",  val: profession   } : null,
    relationship ? { icon: "💑", label: "Отношения",       val: relationship } : null,
    wantsChildren ? { icon: "👶", label: "Хочет детей",    val: wantsChildren } : null,
    hasChildren  ? { icon: "🧒", label: "Есть дети",       val: "Да"         } : null,
  ].filter(Boolean) as { icon: string; label: string; val: string }[];
  if (!items.length) return null;
  return (
    <div className="vm-card rounded-2xl p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">О себе</p>
      <div className="grid grid-cols-2 gap-3">
        {items.map(({ icon, label, val }) => (
          <div key={label} className="flex items-center gap-2">
            <span className="text-base">{icon}</span>
            <div>
              <p className="text-[11px] text-gray-500">{label}</p>
              <p className="text-sm text-white font-medium">{val}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatsBar({ matchCount, likeCount }: { matchCount: number; likeCount: number }) {
  const activity = likeCount > 50 ? "Очень активный" : likeCount > 10 ? "Активный" : "Новичок";
  const popularity = likeCount > 100 ? "Топ 5%" : likeCount > 50 ? "Топ 12%" : likeCount > 20 ? "Топ 30%" : null;
  return (
    <div className="grid grid-cols-3 gap-2">
      <StatChip icon={<Zap size={13} className="text-yellow-400" />} label="Активность" value={activity} />
      <StatChip icon={<span className="text-sm">💬</span>} label="Ответы" value="Быстро" />
      {popularity
        ? <StatChip icon={<span className="text-sm">🔥</span>} label="Популярность" value={popularity} />
        : <StatChip icon={<Star size={13} className="text-fuchsia-400" />} label="Мэтчи" value={String(matchCount)} />
      }
    </div>
  );
}

function StatChip({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 p-3 rounded-2xl"
      style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="flex items-center gap-1.5 text-[11px] text-gray-500">{icon}<span>{label}</span></div>
      <p className="text-sm font-semibold text-white">{value}</p>
    </div>
  );
}
