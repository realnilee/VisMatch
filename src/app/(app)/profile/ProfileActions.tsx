"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X, Loader2, KeyRound } from "lucide-react";
import { updateProfile, changePassword } from "@/server/actions/profile";
import { Modal } from "@/components/shared/Modal";
import { CityAutocomplete } from "@/components/ui/CityAutocomplete";

const BODY_TYPES = ["Худощавое", "Обычное", "Спортивное", "Пышное", "Полное"];
const EDUCATIONS: { value: string; label: string }[] = [
  { value: "School",   label: "Школа" },
  { value: "College",  label: "Колледж" },
  { value: "Bachelor", label: "Бакалавр" },
  { value: "Master",   label: "Магистр" },
  { value: "PhD",      label: "PhD / Кандидат" },
  { value: "Other",    label: "Другое" },
];
const RELATIONSHIPS = ["Моногамия", "Открытые отношения", "Не определился"];
const WANTS_CHILDREN = ["Да", "Возможно", "Нет", "Не думаю об этом"];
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
  // deleteAccount removed from props — now handled by DeleteAccountModal API call
  bio: string | null;
  city: string | null;
  country: string;
  bodyType: string | null;
  hairColor: string | null;
  eyeColor: string | null;
  lookingFor: string;
  interests: string;
  occupation: string | null;
  profession: string | null;
  education: string | null;
  relationship: string | null;
  wantsChildren: string | null;
  hasChildren: boolean;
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

export function ProfileActions({
  profile,
  externalEditOpen,
  onExternalEditClose,
}: {
  profile: ProfileData;
  externalEditOpen?: boolean;
  onExternalEditClose?: () => void;
}) {
  const router = useRouter();
  const [_editOpen, _setEditOpen] = useState(false);
  const editOpen = externalEditOpen || _editOpen;
  function setEditOpen(v: boolean) {
    _setEditOpen(v);
    if (!v) onExternalEditClose?.();
  }
  const [pwOpen, setPwOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState("");
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwPending, setPwPending] = useState(false);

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
    occupation: profile.occupation ?? "",
    profession: profile.profession ?? "",
    education: profile.education ?? "",
    relationship: profile.relationship ?? "",
    wantsChildren: profile.wantsChildren ?? "",
    hasChildren: profile.hasChildren,
  });

  function toggleArr(field: "lookingFor" | "interests", val: string) {
    setForm((f) => {
      const arr = f[field];
      return { ...f, [field]: arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val] };
    });
  }

  async function handlePasswordChange() {
    setPwError("");
    if (!pwForm.current) { setPwError("Введите текущий пароль"); return; }
    if (pwForm.next.length < 8) { setPwError("Новый пароль — минимум 8 символов"); return; }
    if (pwForm.next !== pwForm.confirm) { setPwError("Пароли не совпадают"); return; }
    setPwPending(true);
    try {
      const res = await changePassword(pwForm.current, pwForm.next);
      if (res?.error) { setPwError(res.error); }
      else { setPwSuccess(true); setPwForm({ current: "", next: "", confirm: "" }); }
    } finally { setPwPending(false); }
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
        occupation: form.occupation,
        profession: form.profession,
        education: form.education,
        relationship: form.relationship,
        wantsChildren: form.wantsChildren,
        hasChildren: form.hasChildren,
      });
      if (res?.error) {
        setSaveError(res.error);
      } else {
        setEditOpen(false);
        router.refresh();
      }
    });
  }


  return (
    <>
      {/* Password change modal */}
      <Modal open={pwOpen} onClose={() => setPwOpen(false)} position="center">
        <div className="w-full max-w-sm mx-auto rounded-3xl overflow-hidden"
          style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}>
          <div className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            <span className="text-white font-semibold">Смена пароля</span>
            <button onClick={() => setPwOpen(false)}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors">
              <X size={18} className="text-gray-400" />
            </button>
          </div>
          <div className="p-5 flex flex-col gap-4">
            {pwSuccess ? (
              <div className="text-center py-4">
                <p className="text-green-400 font-semibold mb-1">Пароль изменён</p>
                <p className="text-gray-500 text-sm">Используйте новый пароль при следующем входе.</p>
                <button onClick={() => setPwOpen(false)}
                  className="mt-4 vm-gradient-btn px-6 py-2.5 rounded-xl text-white text-sm font-semibold">
                  Готово
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Текущий пароль</label>
                  <input type="password" value={pwForm.current}
                    onChange={(e) => setPwForm((f) => ({ ...f, current: e.target.value }))}
                    className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none"
                    style={INPUT_STYLE} />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Новый пароль</label>
                  <input type="password" value={pwForm.next}
                    onChange={(e) => setPwForm((f) => ({ ...f, next: e.target.value }))}
                    className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none"
                    style={INPUT_STYLE} />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5">Повторите новый пароль</label>
                  <input type="password" value={pwForm.confirm}
                    onChange={(e) => setPwForm((f) => ({ ...f, confirm: e.target.value }))}
                    className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none"
                    style={INPUT_STYLE} />
                </div>
                {pwError && <p className="text-red-400 text-xs text-center">{pwError}</p>}
                <button onClick={handlePasswordChange} disabled={pwPending}
                  className="vm-gradient-btn w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2">
                  {pwPending ? <Loader2 size={16} className="animate-spin" /> : "Сохранить пароль"}
                </button>
              </>
            )}
          </div>
        </div>
      </Modal>

      {/* Edit modal — portal, bottom sheet on mobile.
          Modal gives this element max-h: 92dvh and flex-col.
          We split into: fixed header (shrink-0) + scrollable body (flex-1 overflow-y-auto). */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} position="bottom">
        {/* Outer shell: full-width sheet, flex column, heights controlled by Modal */}
        <div
          className="flex flex-col w-full sm:max-w-lg sm:mx-auto rounded-t-3xl sm:rounded-3xl overflow-hidden"
          style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}
        >
          {/* ── Sticky sheet header — never scrolls ── */}
          <div
            className="flex items-center justify-between px-5 py-4 shrink-0"
            style={{ background: "#0D0D1A", borderBottom: "1px solid rgba(255,255,255,0.06)" }}
          >
            <span className="text-white font-semibold">Редактировать профиль</span>
            <button
              onClick={() => setEditOpen(false)}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-white/10 active:scale-90"
            >
              <X size={18} className="text-gray-400" />
            </button>
          </div>

          {/* ── Scrollable content area ── */}
          <div
            className="flex-1 overflow-y-auto overscroll-contain"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
          <div className="p-5 flex flex-col gap-5" style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}>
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
            <CityAutocomplete
              value={form.city}
              onChange={(v) => setForm((f) => ({ ...f, city: v }))}
              countryCode={form.country}
              label="Город"
            />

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

            {/* Occupation */}
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Работа / Должность</label>
              <input
                value={form.occupation}
                onChange={(e) => setForm((f) => ({ ...f, occupation: e.target.value }))}
                maxLength={60}
                placeholder="Например: Дизайнер, IT, Врач…"
                className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none"
                style={INPUT_STYLE}
              />
            </div>

            {/* Profession */}
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Специальность / Профессия</label>
              <input
                value={form.profession}
                onChange={(e) => setForm((f) => ({ ...f, profession: e.target.value }))}
                maxLength={60}
                placeholder="Например: Frontend-разработчик, Архитектор…"
                className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none"
                style={INPUT_STYLE}
              />
            </div>

            {/* Education */}
            <div>
              <p className="text-xs text-gray-400 mb-2">Образование</p>
              <div className="flex flex-wrap gap-2">
                {EDUCATIONS.map(({ value, label }) => (
                  <Chip key={value} label={label} selected={form.education === value} onClick={() => setForm((f) => ({ ...f, education: f.education === value ? "" : value }))} />
                ))}
              </div>
            </div>

            {/* Relationship type */}
            <div>
              <p className="text-xs text-gray-400 mb-2">Тип отношений</p>
              <div className="flex flex-wrap gap-2">
                {RELATIONSHIPS.map((r) => (
                  <Chip key={r} label={r} selected={form.relationship === r} onClick={() => setForm((f) => ({ ...f, relationship: f.relationship === r ? "" : r }))} />
                ))}
              </div>
            </div>

            {/* Wants children */}
            <div>
              <p className="text-xs text-gray-400 mb-2">Хочет детей</p>
              <div className="flex flex-wrap gap-2">
                {WANTS_CHILDREN.map((w) => (
                  <Chip key={w} label={w} selected={form.wantsChildren === w} onClick={() => setForm((f) => ({ ...f, wantsChildren: f.wantsChildren === w ? "" : w }))} />
                ))}
              </div>
            </div>

            {/* Has children */}
            <div>
              <p className="text-xs text-gray-400 mb-2">Есть дети</p>
              <div className="flex gap-2">
                <Chip label="Да" selected={form.hasChildren} onClick={() => setForm((f) => ({ ...f, hasChildren: true }))} />
                <Chip label="Нет" selected={!form.hasChildren} onClick={() => setForm((f) => ({ ...f, hasChildren: false }))} />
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

            {/* Change password */}
            <button
              type="button"
              onClick={() => { setPwOpen(true); setPwError(""); setPwSuccess(false); setPwForm({ current: "", next: "", confirm: "" }); }}
              className="w-full py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#9ca3af" }}
            >
              <KeyRound size={15} />
              Сменить пароль
            </button>

            {/* Save button */}
            <button
              onClick={handleSave}
              disabled={isPending}
              className="vm-gradient-btn w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              {isPending ? <Loader2 size={16} className="animate-spin" /> : "Сохранить"}
            </button>
          </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
