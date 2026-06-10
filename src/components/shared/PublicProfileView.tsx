"use client";

import Link from "next/link";
import { ArrowLeft, Quote, MessageCircle } from "lucide-react";
import { ProfileHero, InterestGrid, LookingForTags, LifestyleRow } from "@/app/(app)/profile/ProfileHero";
import { PhotoGrid } from "@/app/(app)/profile/PhotoGrid";
import type { Plan } from "@/lib/profile-utils";
import { useState } from "react";

type Photo = { id: string; url: string; isMain: boolean };

export type PublicProfileData = {
  userId: string;
  displayName: string;
  username: string;
  age: number;
  city: string | null;
  country: string;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  lookingFor: string[];
  interests: string[];
  bodyType: string | null;
  hairColor: string | null;
  eyeColor: string | null;
  height: number | null;
  hasTattoos: boolean;
  hasPiercings: boolean;
  smoking: string | null;
  alcohol: string | null;
  sport: string | null;
  dayMode: string | null;
  languages: string[];
  plan: Plan;
  zodiacSign: string;
  zodiacEmoji: string;
  isVerified: boolean;
  isOnline: boolean;
  lastSeenLabel: string;
  isNew: boolean;
  isPopular: boolean;
  matchId: string | null;
};

export function PublicProfileView({
  profile,
  photos,
  backHref = "/feed",
}: {
  profile: PublicProfileData;
  photos: Photo[];
  backHref?: string;
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const hasAppearance = profile.bodyType || profile.hairColor || profile.eyeColor
    || profile.height || profile.hasTattoos || profile.hasPiercings;

  return (
    <div className="flex-1 overflow-y-auto overscroll-contain">
      <div className="max-w-2xl mx-auto w-full px-4 py-5 pb-24 sm:pb-8 space-y-3">

        {/* ── Back link ── */}
        <Link href={backHref}
          className="inline-flex items-center gap-1.5 text-gray-400 hover:text-white transition-colors text-sm">
          <ArrowLeft size={15} /> Назад
        </Link>

        {/* ── Hero card (read-only) ── */}
        <div>
          <ProfileHero
            displayName={profile.displayName}
            age={profile.age}
            username={profile.username}
            city={profile.city}
            country={profile.country}
            avatarUrl={profile.avatarUrl}
            coverUrl={profile.coverUrl}
            plan={profile.plan}
            isVerified={profile.isVerified}
            isOnline={profile.isOnline}
            zodiacEmoji={profile.zodiacEmoji}
            zodiacSign={profile.zodiacSign}
            completeness={0}
            readOnly={true}
          />

          {/* Status + signals below hero */}
          <div className="flex items-center justify-between px-1 mt-2.5 flex-wrap gap-2">
            <p className="text-xs" style={{ color: profile.isOnline ? "#4ade80" : "#6b7280" }}>
              {profile.lastSeenLabel}
            </p>
            <div className="flex gap-1.5">
              {profile.isNew && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                  style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80" }}>
                  ✦ Новый
                </span>
              )}
              {profile.isPopular && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                  style={{ background: "rgba(217,70,239,0.12)", border: "1px solid rgba(217,70,239,0.3)", color: "#f0abfc" }}>
                  🔥 Популярный
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── CTA — message if matched ── */}
        {profile.matchId ? (
          <Link href={`/matches/${profile.matchId}`}
            className="vm-gradient-btn w-full py-3.5 rounded-2xl text-white text-sm font-semibold flex items-center justify-center gap-2">
            <MessageCircle size={16} />
            Написать сообщение
          </Link>
        ) : (
          <p className="text-center text-xs text-gray-600 italic py-1">
            Лайкни в ленте, чтобы написать
          </p>
        )}

        {/* ── Bio ── */}
        {profile.bio && (
          <div className="vm-card rounded-2xl px-4 py-3.5 flex items-start gap-3"
            style={{ borderColor: "rgba(217,70,239,0.12)" }}>
            <Quote size={15} className="text-fuchsia-500 shrink-0 mt-0.5 opacity-80" />
            <p className="text-gray-300 text-sm leading-relaxed italic">{profile.bio}</p>
          </div>
        )}

        {/* ── Looking for ── */}
        {profile.lookingFor.length > 0 && (
          <div className="vm-card rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Ищет</p>
            <LookingForTags items={profile.lookingFor} />
          </div>
        )}

        {/* ── Appearance ── */}
        {hasAppearance && (
          <div className="vm-card rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Внешность</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 text-sm">
              {[
                profile.bodyType  ? ["Телосложение", profile.bodyType]        : null,
                profile.hairColor ? ["Волосы",        profile.hairColor]       : null,
                profile.eyeColor  ? ["Глаза",         profile.eyeColor]        : null,
                profile.height    ? ["Рост",           `${profile.height} см`] : null,
                profile.hasTattoos   ? ["Тату",    "Есть"] : null,
                profile.hasPiercings ? ["Пирсинг", "Есть"] : null,
              ]
                .filter((x): x is [string, string] => x !== null)
                .map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5">
                    <span className="text-gray-500 text-xs">{k}</span>
                    <span className="text-white font-medium">{v}</span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ── Interests ── */}
        <InterestGrid interests={profile.interests} />

        {/* ── Lifestyle ── */}
        <LifestyleRow
          smoking={profile.smoking}
          alcohol={profile.alcohol}
          sport={profile.sport}
          dayMode={profile.dayMode}
        />

        {/* ── Languages ── */}
        {profile.languages.length > 0 && (
          <div className="vm-card rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Языки</p>
            <div className="flex flex-wrap gap-2">
              {profile.languages.map((l) => (
                <span key={l} className="px-3 py-1 rounded-full text-xs text-gray-300"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.09)" }}>
                  {l}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* ── Photo gallery ── */}
        {photos.length > 0 && (
          <PhotoGrid
            photos={photos}
            lightboxIndex={lightboxIndex}
            onLightboxChange={setLightboxIndex}
          />
        )}
      </div>
    </div>
  );
}
