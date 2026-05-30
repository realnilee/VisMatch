"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { Edit, LogOut, Trash2, X, Loader2 } from "lucide-react";
import { updateProfile, deleteAccount } from "@/server/actions/profile";

const BODY_TYPES = ["Худощавое", "Обычное", "Спортивное", "Пышное", "Полное"];
const HAIR_COLORS = ["Чёрные", "Тёмные", "Светлые", "Рыжие", "Серые", "Другой"];
const EYE_COLORS = ["Карие", "Голубые", "Зелёные", "Серые", "Другой"];
const LOOKING_FOR = ["Общение", "Флирт", "Секс", "Отношения", "Дружба"];
const INTERESTS = [
  "Спорт", "Музыка", "Кино", "Путешествия", "Игры",
  "Кулинария", "Чтение", "Танцы", "Фото", "Мода",
  "Природа", "Фитнес", "Технологии", "Искусство",
];
const COUNTRIES = [
  { code: "RU", name: "Россия" }, { code: "UA", name: "Украина" },
  { code: "BY", name: "Беларусь" }, { code: "KZ", name: "Казахстан" },
  { code: "UZ", name: "Узбекистан" }, { code: "AZ", name: "Азербайджан" },
  { code: "GE", name: "Грузия" }, { code: "AM", name: "Армения" },
  { code: "MD", name: "Молдова" }, { code: "DE", name: "Германия" },
  { code: "FR", name: "Франция" }, { code: "GB", name: "Великобритания" },
  { code: "US", name: "США" }, { code: "TR", name: "Турция" },
  { code: "PL", name: "Польша" }, { code: "CZ", name: "Чехия" },
  { code: "RS", name: "Сербия" }, { code: "IL", name: "Израиль" },
  { code: "TH", name: "Таиланд" }, { code: "OTHER", name: "Другая" },
];

interface ProfileData {
  displayName: string;
  bio: string | null;
  city: string | null;
  country: string;
  bodyType: string | null;
  hairColor: string | null;
  eyeColor: string | null;
  lookingFor: string;
  interests: string;
}

const INPUT_STYLE = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.08)",
} as const;

const SELECT_STYLE = {
  background: "rgba(255,255,255,0.06)",
  border: "1px solid rgba(255,255,255,0.08)",
} as const;

function Chip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="px-3 py-1.5 rounded-full text-xs font-medium transition-all border"
      style={selected
        ? { background: "rgba(217,70,239,0.2)", borderColor: "rgba(217,70,239,0.5)", color: "#f0abfc" }
        : { background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.09)", color: "#9ca3af" }
      }
    >
      {label}
    </button>
  );
}

export function ProfileActions({ profile }: { profile: ProfileData }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState("");

  const [form, setForm] = useState({
    displayName: profile.displayName,
    bio: profile.bio ?? "",
    city: profile.city ?? "",
    country: profile.country,
    bodyType: profile.bodyType ?? "",
    hairColor: profile.hairColor ?? "",
    eyeColor: profile.eyeColor ?? "",
    lookingFor: profile.lookingFor.split(",").filter(Boolean),
    interests: profile.interests.split(",").filter(Boolean),
  });

  function toggleArr(field: "lookingFor" | "interests", val: string) {
    setForm((f) => {
      const arr = f[field];
      return { ...f, [field]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] };
    });
  }

  function handleSave() {
    setSaveError("");
    startTransition(async () => {
      const res = await updateProfile({
        displayName: form.displayName,
        bio: form.bio,
        city: form.city,
        country: form.country,
        bodyType: form.bodyType,
        hairColor: form.hairColor,
        eyeColor: form.eyeColor,
        lookingFor: form.lookingFor,
        interests: form.interests,
      });
      if (res?.error) {
        setSaveError(res.error);
      } else {
        setEditOpen(false);
        router.refresh();
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const res = await deleteAccount();
      if (res?.success) {
        await signOut({ callbackUrl: "/register" });
      }
    });
  }

  return (
    <>
      {/* Action buttons */}
      <div className="flex flex-col gap-2 mt-2">
        <button
          onClick={() => setEditOpen(true)}
          className="w-full py-3 rounded-2xl text-sm font-medium flex items-center justify-center gap-2 transition-all"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}
        >
          <Edit size={16} />
          Редактировать профиль
        </button>
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="w-full py-3 rounded-2xl text-sm font-medium flex items-center justify-center gap-2 transition-all"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", color: "#6b7280" }}
        >
          <LogOut size={16} />
          Выйти из аккаунта
        </button>
        <button
          onClick={() => setConfirmDelete(true)}
          className="w-full py-3 rounded-2xl text-sm font-medium flex items-center justify-center gap-2 transition-all"
          style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}
        >
          <Trash2 size={16} />
          Удалить аккаунт
        </button>
      </div>

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
          <div className="w-full max-w-sm rounded-2xl p-6 text-center" style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}>
            <Trash2 size={32} className="text-red-400 mx-auto mb-3" />
            <h2 className="text-white font-bold text-lg mb-2">Удалить аккаунт?</h2>
            <p className="text-gray-400 text-sm mb-6">Это действие необратимо. Все данные, фото и совпадения будут удалены навсегда.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-2.5 rounded-xl text-sm text-gray-400 transition-all"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
              >
                Отмена
              </button>
              <button
                onClick={handleDelete}
                disabled={isPending}
                className="flex-1 py-2.5 rounded-xl text-sm text-white font-medium transition-all flex items-center justify-center gap-2"
                style={{ background: "rgba(239,68,68,0.8)" }}
              >
                {isPending ? <Loader2 size={14} className="animate-spin" /> : "Удалить"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: "rgba(0,0,0,0.7)" }}>
          <div
            className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            {/* Header */}
            <div className="sticky top-0 flex items-center justify-between px-5 py-4 z-10" style={{ background: "#0D0D1A", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <span className="text-white font-semibold">Редактировать профиль</span>
              <button onClick={() => setEditOpen(false)}>
                <X size={20} className="text-gray-400" />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-5">
              {/* Display name */}
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Имя</label>
                <input
                  value={form.displayName}
                  onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                  maxLength={40}
                  className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none"
                  style={INPUT_STYLE}
                />
              </div>

              {/* Bio */}
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">О себе</label>
                <textarea
                  value={form.bio}
                  onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  maxLength={300}
                  rows={3}
                  placeholder="Напиши несколько слов о себе..."
                  className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none resize-none"
                  style={INPUT_STYLE}
                />
              </div>

              {/* Country */}
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Страна</label>
                <select
                  value={form.country}
                  onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                  className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none appearance-none"
                  style={SELECT_STYLE}
                >
                  {COUNTRIES.map(({ code, name }) => (
                    <option key={code} value={code} style={{ background: "#0A0A14" }}>{name}</option>
                  ))}
                </select>
              </div>

              {/* City */}
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Город</label>
                <input
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                  placeholder="Москва"
                  className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none"
                  style={INPUT_STYLE}
                />
              </div>

              {/* Body type */}
              <div>
                <p className="text-xs text-gray-400 mb-2">Телосложение</p>
                <div className="flex flex-wrap gap-2">
                  {BODY_TYPES.map((bt) => (
                    <Chip key={bt} label={bt} selected={form.bodyType === bt} onClick={() => setForm((f) => ({ ...f, bodyType: bt }))} />
                  ))}
                </div>
              </div>

              {/* Hair color */}
              <div>
                <p className="text-xs text-gray-400 mb-2">Цвет волос</p>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((hc) => (
                    <Chip key={hc} label={hc} selected={form.hairColor === hc} onClick={() => setForm((f) => ({ ...f, hairColor: hc }))} />
                  ))}
                </div>
              </div>

              {/* Eye color */}
              <div>
                <p className="text-xs text-gray-400 mb-2">Цвет глаз</p>
                <div className="flex flex-wrap gap-2">
                  {EYE_COLORS.map((ec) => (
                    <Chip key={ec} label={ec} selected={form.eyeColor === ec} onClick={() => setForm((f) => ({ ...f, eyeColor: ec }))} />
                  ))}
                </div>
              </div>

              {/* Looking for */}
              <div>
                <p className="text-xs text-gray-400 mb-2">Что ищешь?</p>
                <div className="flex flex-wrap gap-2">
                  {LOOKING_FOR.map((lf) => (
                    <Chip key={lf} label={lf} selected={form.lookingFor.includes(lf)} onClick={() => toggleArr("lookingFor", lf)} />
                  ))}
                </div>
              </div>

              {/* Interests */}
              <div>
                <p className="text-xs text-gray-400 mb-2">Интересы</p>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map((int) => (
                    <Chip key={int} label={int} selected={form.interests.includes(int)} onClick={() => toggleArr("interests", int)} />
                  ))}
                </div>
              </div>

              {saveError && <p className="text-red-400 text-xs text-center">{saveError}</p>}

              {/* Save button */}
              <button
                onClick={handleSave}
                disabled={isPending}
                className="w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
              >
                {isPending ? <Loader2 size={16} className="animate-spin" /> : "Сохранить"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
