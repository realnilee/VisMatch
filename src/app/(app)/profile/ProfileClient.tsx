"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, Quote, Eye, Lock, Check, AlertCircle, TrendingUp, Flame, Gift, X, BadgeCheck, LogOut, Trash2 } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/server/actions/logout";
import { ProfileHero, InterestGrid, LookingForTags, LifestyleRow, AboutMeRow, StatsBar } from "./ProfileHero";
import { MediaManager, type MediaPhoto } from "./MediaManager";
import { ProfileActions } from "./ProfileActions";
import { VideoSection } from "@/components/shared/VideoSection";
import { VerificationSection } from "@/components/shared/VerificationSection";
import { UpgradeModal } from "@/components/shared/UpgradeModal";
import { BoostButton } from "@/components/shared/BoostButton";
import { DeleteAccountModal } from "@/components/shared/DeleteAccountModal";
import type { Plan } from "@/lib/profile-utils";
import type { Plan as PlanFeature } from "@/lib/plans";

type ProfileViewer = {
  id: string;
  createdAt: string;
  viewer: {
    id: string;
    profile: { displayName: string; avatarUrl: string | null; city: string | null; isVerified: boolean } | null;
  };
};

function WhoViewedMe({ plan }: { plan: Plan }) {
  const [data, setData] = useState<{ views: ProfileViewer[]; count: number; locked: boolean } | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  useEffect(() => {
    setFetchError(false);
    fetch("/api/profile-views")
      .then((r) => {
        if (!r.ok) throw new Error("fetch error");
        return r.json();
      })
      .then(setData)
      .catch(() => setFetchError(true));
  }, []);

  if (fetchError) {
    return (
      <div className="vm-card rounded-2xl p-4">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Кто смотрел профиль</p>
        <p className="text-sm text-gray-600 text-center py-3">Не удалось загрузить данные</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="vm-card rounded-2xl p-4">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Кто смотрел профиль</p>
        <div className="h-16 flex items-center justify-center">
          <div className="w-5 h-5 rounded-full border-2 border-fuchsia-500/30 border-t-fuchsia-500 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <>
      <UpgradeModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} feature="WHO_VIEWED_ME" currentPlan={plan} />
      <div className="vm-card rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-gray-500 uppercase tracking-wider">Кто смотрел профиль</p>
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Eye size={12} />
            {data.count > 0 ? `${data.count} просмотр${data.count === 1 ? "" : data.count < 5 ? "а" : "ов"}` : "0 просмотров"}
          </div>
        </div>

        {data.locked ? (
          <button
            onClick={() => setUpgradeOpen(true)}
            className="w-full flex flex-col items-center gap-2 py-4 rounded-xl transition-colors"
            style={{ background: "rgba(217,70,239,0.06)", border: "1px dashed rgba(217,70,239,0.3)" }}
          >
            <Lock size={20} className="text-fuchsia-500/60" />
            <p className="text-sm text-gray-400">
              {data.count > 0 ? `${data.count} ${data.count === 1 ? "человек" : "человека"} смотрели твой профиль` : "Открой, кто смотрел твой профиль"}
            </p>
            <span className="text-xs text-fuchsia-400 font-semibold">Открыть в PLUS →</span>
          </button>
        ) : data.views.length === 0 ? (
          <p className="text-sm text-gray-600 text-center py-3">Пока никто не смотрел профиль</p>
        ) : (
          <div className="flex flex-col gap-2">
            {data.views.map((v) => (
              <div key={v.id} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full overflow-hidden shrink-0"
                  style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.2)" }}>
                  {v.viewer.profile?.avatarUrl ? (
                    <img src={v.viewer.profile.avatarUrl} className="w-full h-full object-cover" alt="" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-fuchsia-400 text-sm font-bold">
                      {v.viewer.profile?.displayName?.[0] ?? "?"}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium truncate">
                    {v.viewer.profile?.displayName ?? "Пользователь"}
                  </p>
                  {v.viewer.profile?.city && (
                    <p className="text-xs text-gray-500 truncate">{v.viewer.profile.city}</p>
                  )}
                </div>
                <span className="text-[10px] text-gray-600 shrink-0">
                  {timeAgo(v.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "только что";
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ч`;
  return `${Math.floor(h / 24)} д`;
}

function CompletenessV2({ profile, photos }: { profile: ProfileData; photos: MediaPhoto[] }) {
  type Item = { label: string; done: boolean };

  const done: Item[] = [
    { label: "Фото",           done: photos.length > 0 },
    { label: "О себе",         done: !!profile.bio },
    { label: "Интересы",       done: profile.interests.length > 0 },
    { label: "Внешность",      done: !!(profile.bodyType && profile.hairColor) },
    { label: "Образ жизни",    done: !!(profile.smoking || profile.alcohol) },
    { label: "Город",          done: !!profile.city },
    { label: "Ищу",            done: profile.lookingFor.length > 0 },
    { label: "Языки",          done: profile.languages.length > 0 },
    { label: "Профессия",      done: !!profile.profession },
  ].filter(i => i.done);

  const missing: Item[] = [
    { label: "Добавьте видео",      done: !!profile.videoUrl },
    { label: "Добавьте языки",      done: profile.languages.length > 0 },
    { label: "Добавьте профессию",  done: !!profile.profession },
    { label: "Добавьте город",      done: !!profile.city },
    { label: "Расскажите о себе",   done: !!profile.bio },
    { label: "Добавьте интересы",   done: profile.interests.length > 0 },
  ].filter(i => !i.done).slice(0, 3);

  if (missing.length === 0) return null;

  return (
    <div className="vm-card rounded-2xl p-4"
      style={{ borderColor: "rgba(217,70,239,0.18)" }}>
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp size={13} className="text-fuchsia-400" />
        <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Улучшите профиль</p>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-3">
        {done.map(i => (
          <span key={i.label} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] text-green-400"
            style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)" }}>
            <Check size={9} /> {i.label}
          </span>
        ))}
        {missing.map(i => (
          <span key={i.label} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] text-gray-500"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(255,255,255,0.1)" }}>
            <AlertCircle size={9} /> {i.label}
          </span>
        ))}
      </div>

      <div className="flex items-center gap-2 p-2.5 rounded-xl"
        style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.08),rgba(139,92,246,0.06))", border: "1px solid rgba(217,70,239,0.15)" }}>
        <Flame size={13} className="text-fuchsia-400 shrink-0" />
        <p className="text-[11px] text-gray-400 leading-relaxed">
          Заполненный профиль получает до <span className="text-fuchsia-300 font-semibold">3×</span> больше мэтчей
        </p>
      </div>
    </div>
  );
}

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
  verifyStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED" | "PENDING_REVIEW" | "MANUAL_REVIEW";
  vrStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  matchCount: number;
  likeCount: number;
  occupation: string | null;
  profession: string | null;
  hasChildren: boolean;
  wantsChildren: string | null;
  education: string | null;
  relationship: string | null;
  videoUrl: string | null;
};

type ReceivedGift = {
  id: string;
  createdAt: string;
  message: string | null;
  matchId: string | null;
  gift: { name: string; slug: string; emoji: string; imageUrl: string | null };
  sender: { id: string; profile: { displayName: string; avatarUrl: string | null } | null };
};

function ReceivedGiftsSection({ gifts }: { gifts: ReceivedGift[] }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? gifts : gifts.slice(0, 8);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  };

  return (
    <div className="vm-card rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Gift size={14} className="text-fuchsia-400" />
          <p className="text-xs text-gray-500 uppercase tracking-wider">Полученные подарки</p>
        </div>
        <span className="text-xs text-gray-600">{gifts.length}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {visible.map((g) => (
          <div key={g.id} className="flex flex-col items-center gap-1 p-2.5 rounded-2xl text-center"
            style={{ background: "rgba(217,70,239,0.06)", border: "1px solid rgba(217,70,239,0.12)" }}>
            {g.gift.imageUrl
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={g.gift.imageUrl} alt={g.gift.name} className="w-10 h-10 object-contain" />
              : <span className="text-2xl leading-none">{g.gift.emoji}</span>
            }
            <span className="text-[9px] text-gray-400 leading-tight line-clamp-2">{g.gift.name}</span>
            <span className="text-[9px] text-fuchsia-400/70">
              от {g.sender.profile?.displayName ?? "?"}
            </span>
            <span className="text-[8px] text-gray-700">{formatDate(g.createdAt)}</span>
          </div>
        ))}
      </div>
      {gifts.length > 8 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-3 w-full py-2 text-xs text-fuchsia-400 hover:text-fuchsia-300 transition-colors rounded-xl"
          style={{ background: "rgba(217,70,239,0.06)" }}
        >
          {showAll ? "Скрыть" : `Посмотреть все (${gifts.length})`}
        </button>
      )}
    </div>
  );
}

const BANNER_KEY = "vm_verify_banner_dismissed";

function VerifyBanner({ vrStatus }: { vrStatus: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(BANNER_KEY)) return;
    if (vrStatus === "PENDING" || vrStatus === "APPROVED") return;
    setVisible(true);
  }, [vrStatus]);

  function dismiss() {
    localStorage.setItem(BANNER_KEY, "1");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="mx-4 mt-3 rounded-2xl px-4 py-3 flex items-center gap-3"
      style={{ background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.3)" }}>
      <BadgeCheck size={16} className="text-blue-400 shrink-0" />
      <p className="flex-1 text-sm text-blue-200 leading-snug">
        Подтвердите профиль и получите галочку Verified — повышает доверие в 3×
      </p>
      <button onClick={dismiss} className="text-blue-400/60 hover:text-blue-300 transition-colors shrink-0">
        <X size={14} />
      </button>
    </div>
  );
}

export function ProfileClient({
  profile,
  photos,
  receivedGifts = [],
  coinBalance = 0,
}: {
  profile: ProfileData;
  photos: MediaPhoto[];
  receivedGifts?: ReceivedGift[];
  coinBalance?: number;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [coverUrl, setCoverUrl] = useState(profile.coverUrl);
  const [videoUrl, setVideoUrl] = useState(profile.videoUrl);
  const [premiumOpen, setPremiumOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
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
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <UpgradeModal open={premiumOpen} onClose={() => setPremiumOpen(false)} feature="SUPERLIKE" currentPlan={profile.plan} />
      {!profile.isVerified && <VerifyBanner vrStatus={profile.vrStatus} />}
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

        {/* ── About me ── */}
        <AboutMeRow
          hasChildren={profile.hasChildren}
          wantsChildren={profile.wantsChildren}
          education={profile.education}
          relationship={profile.relationship}
          occupation={profile.occupation}
          profession={profile.profession}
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

        {/* ── Profile completeness V2 ── */}
        <CompletenessV2 profile={profile} photos={photos} />

        {/* ── Who viewed me ── */}
        <WhoViewedMe plan={profile.plan} />

        {/* ── Media manager ── */}
        <MediaManager initialPhotos={photos} onRefresh={refresh} onCoverChange={setCoverUrl} />

        {/* ── VIP video ── */}
        <VideoSection
          videoUrl={videoUrl}
          plan={profile.plan}
          editable={true}
          onVideoChange={setVideoUrl}
        />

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
            occupation: profile.occupation,
            profession: profile.profession,
            education: profile.education,
            relationship: profile.relationship,
            wantsChildren: profile.wantsChildren,
            hasChildren: profile.hasChildren,
          }}
          externalEditOpen={editOpen}
          onExternalEditClose={() => setEditOpen(false)}
        />

        {/* ── Verification ── */}
        <div className="vm-card rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Верификация</p>
          <VerificationSection isVerified={profile.isVerified} vrStatus={profile.vrStatus} />
        </div>

        {/* ── Received gifts ── */}
        {receivedGifts.length > 0 && (
          <ReceivedGiftsSection gifts={receivedGifts} />
        )}

        {/* ── Stats ── */}
        <div className="vm-card rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Статистика</p>
          <StatsBar matchCount={profile.matchCount} likeCount={profile.likeCount} />
        </div>

        {/* ── Boost ── */}
        {profile.plan !== "FREE" && (
          <div className="vm-card rounded-2xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Boost профиля</p>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-gray-400">Попади в топ ленты на 30 минут</p>
              <BoostButton plan={profile.plan as PlanFeature} />
            </div>
          </div>
        )}

        {/* ── Quick links ── */}
        <div className="grid grid-cols-2 gap-2">
          <Link href="/wallet"
            className="flex items-center gap-2 px-4 py-3 rounded-2xl text-sm text-gray-300 hover:text-white transition-colors"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <span className="text-base">💰</span> Кошелёк
          </Link>
          <Link href="/shop"
            className="flex items-center gap-2 px-4 py-3 rounded-2xl text-sm text-gray-300 hover:text-white transition-colors"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <span className="text-base">🛍️</span> Магазин
          </Link>
        </div>

        {/* ── Premium CTA ── */}
        {profile.plan === "FREE" && (
          <button
            onClick={() => setPremiumOpen(true)}
            className="vm-gradient-btn w-full py-3.5 rounded-2xl text-white font-semibold text-sm flex items-center justify-center gap-2"
          >
            <Crown size={15} />
            Премиум возможности
          </button>
        )}

        {/* ── Account actions ── */}
        <div className="flex flex-col gap-2">
          <form action={logoutAction} className="w-full">
            <button
              type="submit"
              className="w-full py-3 rounded-2xl text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", color: "#6b7280" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#9ca3af"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.13)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#6b7280"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; }}
            >
              <LogOut size={16} />
              Выйти из аккаунта
            </button>
          </form>
          <button
            onClick={() => setDeleteOpen(true)}
            className="vm-btn-danger w-full py-3 rounded-2xl text-sm font-medium flex items-center justify-center gap-2"
          >
            <Trash2 size={16} />
            Удалить аккаунт
          </button>
        </div>

        <DeleteAccountModal
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          displayName={profile.displayName}
        />
      </div>
    </div>
  );
}
