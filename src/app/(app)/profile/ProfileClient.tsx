"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, Quote } from "lucide-react";
import { ProfileHero, InterestGrid, LookingForTags, LifestyleRow, StatsBar } from "./ProfileHero";
import { MediaManager, type MediaPhoto } from "./MediaManager";
import { ProfileActions } from "./ProfileActions";
import type { Plan } from "@/lib/profile-utils";

type ProfileData = {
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
  plan: Plan;
  zodiacSign: string;
  zodiacEmoji: string;
  completeness: number;
  smoking: string | null;
  alcohol: string | null;
  sport: string | null;
  dayMode: string | null;
  languages: string[];
  isVerified: boolean;
  matchCount: number;
  likeCount: number;
};

export function ProfileClient({ profile, photos }: { profile: ProfileData; photos: MediaPhoto[] }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [coverUrl, setCoverUrl] = useState(profile.coverUrl);
  const refresh = useCallback(() => router.refresh(), [router]);

  async function handleCoverUpload(file: File) {
    const fd = new FormData();
    fd.append("cover", file);
    const res = await fetch("/api/profile/cover", { method: "POST", body: fd });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      alert(d.error ?? "Ошибка загрузки обложки");
      return;
    }
    const { url } = await res.json();
    setCoverUrl(url);
    router.refresh();
  }

  const hasAppearance = profile.bodyType || profile.hairColor || profile.eyeColor
    || profile.height || profile.hasTattoos || profile.hasPiercings;

  return (
    <div className="flex-1 overflow-y-auto overscroll-contain">
      {/*
       * Unified container — same max-width for hero AND all content cards.
       * max-w-2xl (672px) keeps it mobile-first but gives enough room on desktop.
       */}
      <div className="max-w-2xl mx-auto w-full px-4 py-5 pb-24 sm:pb-8 space-y-3">

        {/* ── Hero card ── */}
        <ProfileHero
          displayName={profile.displayName}
          age={profile.age}
          username={profile.username}
          city={profile.city}
          country={profile.country}
          avatarUrl={profile.avatarUrl}
          coverUrl={coverUrl}
          plan={profile.plan}
          isVerified={profile.isVerified}
          isOnline={true}
          zodiacEmoji={profile.zodiacEmoji}
          zodiacSign={profile.zodiacSign}
          completeness={profile.completeness}
          onEditCover={handleCoverUpload}
          onEditProfile={() => setEditOpen(true)}
          readOnly={false}
        />

        {/* ── Quote / Bio ── */}
        {profile.bio && (
          <div className="vm-card rounded-2xl px-4 py-3.5 flex items-start gap-3"
            style={{ borderColor: "rgba(217,70,239,0.15)" }}>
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
                profile.bodyType  ? ["Телосложение", profile.bodyType]      : null,
                profile.hairColor ? ["Волосы",        profile.hairColor]     : null,
                profile.eyeColor  ? ["Глаза",         profile.eyeColor]      : null,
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

        {/* ── Media manager ── */}
        <MediaManager initialPhotos={photos} onRefresh={refresh} />

        {/* ── Edit/logout/delete actions ── */}
        <ProfileActions
          profile={{
            displayName: profile.displayName,
            bio: profile.bio,
            city: profile.city,
            country: profile.country,
            bodyType: profile.bodyType,
            hairColor: profile.hairColor,
            eyeColor: profile.eyeColor,
            lookingFor: profile.lookingFor.join(","),
            interests: profile.interests.join(","),
          }}
          externalEditOpen={editOpen}
          onExternalEditClose={() => setEditOpen(false)}
        />

        {/* ── Stats ── */}
        <div className="vm-card rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Статистика</p>
          <StatsBar matchCount={profile.matchCount} likeCount={profile.likeCount} />
        </div>

        {/* ── Premium CTA ── */}
        {profile.plan === "FREE" && (
          <button
            onClick={() => router.push("/premium")}
            className="vm-gradient-btn w-full py-3.5 rounded-2xl text-white font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Crown size={15} />
            Премиум возможности
          </button>
        )}
      </div>
    </div>
  );
}
