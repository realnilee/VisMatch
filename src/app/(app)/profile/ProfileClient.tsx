"use client";

import { useState, useEffect } from "react";
import { MapPin, X } from "lucide-react";
import { ProfileActions } from "./ProfileActions";
import { PhotoGrid } from "./PhotoGrid";

const LF_LABELS: Record<string, string> = {
  Общение: "Общение", Флирт: "Флирт", Секс: "Секс",
  Отношения: "Отношения", Дружба: "Дружба",
};

type Photo = { id: string; url: string; isMain: boolean };

type ProfileData = {
  displayName: string;
  username: string;
  age: number;
  city: string | null;
  bio: string | null;
  avatarUrl: string | null;
  lookingFor: string[];
  interests: string[];
  bodyType: string | null;
  hairColor: string | null;
  eyeColor: string | null;
  height: number | null;
  hasTattoos: boolean;
  hasPiercings: boolean;
  country: string;
};

export function ProfileClient({ profile, photos }: { profile: ProfileData; photos: Photo[] }) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [avatarOpen, setAvatarOpen] = useState(false);

  // Lock scroll on any lightbox open
  useEffect(() => {
    const anyOpen = lightboxIndex !== null || avatarOpen;
    document.body.style.overflow = anyOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [lightboxIndex, avatarOpen]);

  // ESC for avatar lightbox
  useEffect(() => {
    if (!avatarOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setAvatarOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [avatarOpen]);

  return (
    <div className="max-w-md mx-auto px-4 py-6 pb-20 sm:pb-6 space-y-4">
      {/* Avatar + name */}
      <div className="vm-card rounded-3xl p-6 flex flex-col items-center gap-4 text-center">
        {profile.avatarUrl ? (
          <button onClick={() => setAvatarOpen(true)} className="focus:outline-none" aria-label="Увеличить фото">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.avatarUrl}
              alt={profile.displayName}
              className="w-24 h-24 rounded-full object-cover hover:opacity-90 transition-opacity cursor-pointer"
              style={{ border: "2px solid rgba(217,70,239,0.5)" }}
            />
          </button>
        ) : (
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-bold"
            style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", border: "2px solid rgba(217,70,239,0.5)", color: "#f0abfc" }}
          >
            {profile.displayName[0].toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold text-white">{profile.displayName}, {profile.age}</h1>
          <p className="text-gray-500 text-sm">@{profile.username}</p>
          {profile.city && (
            <p className="text-gray-400 text-sm flex items-center justify-center gap-1 mt-1">
              <MapPin size={12} /> {profile.city}
            </p>
          )}
        </div>
        {profile.bio && <p className="text-gray-400 text-sm leading-relaxed">{profile.bio}</p>}
      </div>

      {/* Photos grid with controlled lightbox */}
      {photos.length > 0 && (
        <PhotoGrid
          photos={photos}
          lightboxIndex={lightboxIndex}
          onLightboxChange={setLightboxIndex}
        />
      )}

      {/* Looking for */}
      {profile.lookingFor.length > 0 && (
        <div className="vm-card rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Ищет</p>
          <div className="flex flex-wrap gap-2">
            {profile.lookingFor.map((lf) => (
              <span key={lf} className="px-3 py-1 rounded-full text-xs font-medium" style={{ background: "rgba(217,70,239,0.2)", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}>
                {LF_LABELS[lf] ?? lf}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Appearance */}
      <div className="vm-card rounded-2xl p-4">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Внешность</p>
        <div className="grid grid-cols-2 gap-y-2 text-sm">
          {[
            profile.bodyType ? ["Телосложение", profile.bodyType] : null,
            profile.hairColor ? ["Волосы", profile.hairColor] : null,
            profile.eyeColor ? ["Глаза", profile.eyeColor] : null,
            profile.height ? ["Рост", `${profile.height} см`] : null,
            ["Тату", profile.hasTattoos ? "Есть" : "Нет"],
            ["Пирсинг", profile.hasPiercings ? "Есть" : "Нет"],
          ].filter((x): x is [string, string] => x !== null).map(([k, v]) => (
            <div key={k} className="flex flex-col gap-0.5">
              <span className="text-gray-500 text-xs">{k}</span>
              <span className="text-white">{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interests */}
      {profile.interests.length > 0 && (
        <div className="vm-card rounded-2xl p-4">
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Интересы</p>
          <div className="flex flex-wrap gap-2">
            {profile.interests.map((interest) => (
              <span key={interest} className="px-3 py-1 rounded-full text-xs" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}>
                {interest}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Actions: edit, logout, delete */}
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
      />

      {/* Avatar lightbox */}
      {avatarOpen && profile.avatarUrl && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.92)" }}
          onClick={() => setAvatarOpen(false)}
        >
          <button
            className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center text-white z-10"
            style={{ background: "rgba(255,255,255,0.15)" }}
            onClick={(e) => { e.stopPropagation(); setAvatarOpen(false); }}
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={profile.avatarUrl}
            alt={profile.displayName}
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
