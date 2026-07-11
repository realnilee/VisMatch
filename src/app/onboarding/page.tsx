"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, ArrowLeft, Check, Loader2, Camera } from "lucide-react";
import Link from "next/link";
import { LogoIcon } from "@/components/landing/LogoIcon";
import { saveProfile } from "@/server/actions/onboarding";
import { CityAutocomplete } from "@/components/ui/CityAutocomplete";

// ── Types ──────────────────────────────────────────────────────────
interface FormData {
  displayName: string;
  birthDay: string;
  birthMonth: string;
  birthYear: string;
  gender: string;
  orientation: string;
  country: string;
  city: string;
  height: string;
  bodyType: string;
  hairColor: string;
  hairColorCustom: string;
  eyeColor: string;
  eyeColorCustom: string;
  ethnicity: string;
  ethnicityCustom: string;
  hasTattoos: boolean;
  hasPiercings: boolean;
  lookingFor: string[];
  interests: string[];
  bio: string;
  smoking: string;
  alcohol: string;
  sport: string;
  languages: string[];
  dayMode: string;
  prefGenders: string[];
  prefAgeMin: number;
  prefAgeMax: number;
  prefBodyTypes: string[];
  prefHairColors: string[];
}

const INITIAL: FormData = {
  displayName: "",
  birthDay: "",
  birthMonth: "",
  birthYear: "",
  gender: "",
  orientation: "",
  country: "",
  city: "",
  height: "",
  bodyType: "",
  hairColor: "",
  hairColorCustom: "",
  eyeColor: "",
  eyeColorCustom: "",
  ethnicity: "",
  ethnicityCustom: "",
  hasTattoos: false,
  hasPiercings: false,
  lookingFor: [],
  interests: [],
  bio: "",
  smoking: "",
  alcohol: "",
  sport: "",
  languages: [],
  dayMode: "",
  prefGenders: [],
  prefAgeMin: 18,
  prefAgeMax: 50,
  prefBodyTypes: [],
  prefHairColors: [],
};

// ── Options ────────────────────────────────────────────────────────
const GENDERS = ["Мужской", "Женский", "Небинарный", "Другой"];
const ORIENTATIONS = ["Гетеро", "Гей/Лесби", "Би", "Пансексуал", "Квир", "Асексуал"];
const BODY_TYPES = ["Худощавое", "Обычное", "Спортивное", "Пышное", "Полное"];
const HAIR_COLORS = [
  { label: "Чёрные", dot: "#1a1a1a" },
  { label: "Тёмные", dot: "#4a3728" },
  { label: "Светлые", dot: "#d4a843" },
  { label: "Рыжие", dot: "#c45c1a" },
  { label: "Серые", dot: "#9ca3af" },
  { label: "Другой", dot: "linear-gradient(135deg,#D946EF,#8B5CF6)" },
];
const EYE_COLORS = [
  { label: "Карие", dot: "#6b3a2a" },
  { label: "Голубые", dot: "#3b82f6" },
  { label: "Зелёные", dot: "#22c55e" },
  { label: "Серые", dot: "#9ca3af" },
  { label: "Другой", dot: "linear-gradient(135deg,#D946EF,#8B5CF6)" },
];
const ETHNICITIES = ["Европейская", "Азиатская", "Африканская", "Латинская", "Смешанная", "Другое"];
const LOOKING_FOR = ["Общение", "Флирт", "Секс", "Отношения", "Дружба"];
const SMOKING_OPTS = ["Нет", "Иногда", "Да"];
const ALCOHOL_OPTS = ["Нет", "Иногда", "Да"];
const SPORT_OPTS = ["Не занимаюсь", "Иногда", "Регулярно"];
const DAYMODE_OPTS = ["Жаворонок", "Сова", "Зависит от дня"];
const LANGUAGES = ["Русский", "Английский", "Украинский", "Немецкий", "Французский", "Испанский", "Итальянский", "Китайский"];
const INTERESTS = [
  "Спорт", "Музыка", "Кино", "Путешествия", "Игры",
  "Кулинария", "Чтение", "Танцы", "Фото", "Мода",
  "Природа", "Фитнес", "Технологии", "Искусство",
];
const COUNTRIES = [
  { code: "RU", name: "Россия" },
  { code: "UA", name: "Украина" },
  { code: "BY", name: "Беларусь" },
  { code: "KZ", name: "Казахстан" },
  { code: "UZ", name: "Узбекистан" },
  { code: "AZ", name: "Азербайджан" },
  { code: "GE", name: "Грузия" },
  { code: "AM", name: "Армения" },
  { code: "MD", name: "Молдова" },
  { code: "DE", name: "Германия" },
  { code: "FR", name: "Франция" },
  { code: "GB", name: "Великобритания" },
  { code: "US", name: "США" },
  { code: "TR", name: "Турция" },
  { code: "PL", name: "Польша" },
  { code: "CZ", name: "Чехия" },
  { code: "RS", name: "Сербия" },
  { code: "IL", name: "Израиль" },
  { code: "TH", name: "Таиланд" },
  { code: "OTHER", name: "Другая" },
];

const SELECT_STYLE = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.08)",
};

const TOTAL_STEPS = 5;
const STEP_TITLES = [
  "Расскажи о себе",
  "Твоя внешность",
  "Цели и интересы",
  "Твои предпочтения",
  "Фото профиля",
];

const PREF_GENDERS = [
  { value: "male", label: "Мужчины" },
  { value: "female", label: "Женщины" },
  { value: "nonbinary", label: "Небинарные" },
  { value: "any", label: "Все" },
];
const PREF_BODY_TYPES = ["Худощавое", "Обычное", "Спортивное", "Пышное", "Полное"];
const PREF_HAIR_COLORS = ["Чёрные", "Тёмные", "Светлые", "Рыжие", "Серые"];

// ── Chip Component ─────────────────────────────────────────────────
function Chip({
  label,
  selected,
  onClick,
  dot,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  dot?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium transition-all duration-200 border"
      style={
        selected
          ? {
              background: "linear-gradient(135deg, rgba(217,70,239,0.22), rgba(139,92,246,0.22))",
              borderColor: "rgba(217,70,239,0.5)",
              color: "#fff",
            }
          : {
              background: "rgba(255,255,255,0.03)",
              borderColor: "rgba(255,255,255,0.09)",
              color: "#9ca3af",
            }
      }
    >
      {dot && (
        <span
          className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
          style={{ background: dot }}
        />
      )}
      {label}
    </button>
  );
}

// ── Toggle ─────────────────────────────────────────────────────────
function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className="flex items-center justify-between w-full px-4 py-3 rounded-xl border transition-colors"
      style={{
        background: "rgba(255,255,255,0.03)",
        borderColor: value ? "rgba(217,70,239,0.4)" : "rgba(255,255,255,0.08)",
      }}
    >
      <span className="text-sm text-gray-300">{label}</span>
      <span
        className="w-10 h-5 rounded-full relative transition-all"
        style={{
          background: value
            ? "linear-gradient(135deg,#D946EF,#8B5CF6)"
            : "rgba(255,255,255,0.1)",
        }}
      >
        <span
          className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all"
          style={{ left: value ? "22px" : "2px" }}
        />
      </span>
    </button>
  );
}

// ── Input ──────────────────────────────────────────────────────────
function Input({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div>
      <label className="block text-xs text-gray-400 mb-1.5">{label}</label>
      <input
        {...props}
        className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
        style={{
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
        onFocus={(e) => (e.currentTarget.style.borderColor = "rgba(217,70,239,0.45)")}
        onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
      />
    </div>
  );
}

// ── Radio group ────────────────────────────────────────────────────
function RadioGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <Chip
            key={opt}
            label={opt}
            selected={value === opt}
            onClick={() => onChange(opt)}
          />
        ))}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────
export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(INITIAL);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const previewUrlsRef = useRef<string[]>([]);

  // Revoke all blob URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);


  const set = (field: keyof FormData, value: unknown) =>
    setForm((f) => ({ ...f, [field]: value }));

  const toggleArr = (field: "lookingFor" | "interests", val: string) => {
    const arr = form[field];
    set(field, arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  // Derived ISO date string from three separate selects
  const birthDate =
    form.birthYear && form.birthMonth && form.birthDay
      ? `${form.birthYear}-${form.birthMonth.padStart(2, "0")}-${form.birthDay.padStart(2, "0")}`
      : "";

  // Resolved values: if "Другой/Другое" selected — use custom text
  const resolvedHairColor =
    form.hairColor === "Другой" ? (form.hairColorCustom.trim() || "Другой") : form.hairColor;
  const resolvedEyeColor =
    form.eyeColor === "Другой" ? (form.eyeColorCustom.trim() || "Другой") : form.eyeColor;
  const resolvedEthnicity =
    form.ethnicity === "Другое" ? (form.ethnicityCustom.trim() || "Другое") : form.ethnicity;

  function handlePhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(e.target.files ?? []);
    if (!incoming.length) return;
    setPhotoFiles((prev) => {
      const combined = [...prev, ...incoming].slice(0, 6);
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      const urls = combined.map((f) => URL.createObjectURL(f));
      previewUrlsRef.current = urls;
      setPhotoPreviews(urls);
      return combined;
    });
    e.target.value = "";
  }

  function removePhoto(index: number) {
    setPhotoFiles((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      const urls = updated.map((f) => URL.createObjectURL(f));
      previewUrlsRef.current = urls;
      setPhotoPreviews(urls);
      return updated;
    });
  }


  function validateStep() {
    setError("");
    if (step === 1) {
      if (!form.displayName.trim()) return setError("Введите имя"), false;
      if (!birthDate) return setError("Укажите дату рождения"), false;
      const age = (Date.now() - new Date(birthDate).getTime()) / (365.25 * 24 * 3600 * 1000);
      if (age < 18) return setError("Тебе должно быть 18+"), false;
      if (!form.gender) return setError("Укажите пол"), false;
      if (!form.orientation) return setError("Укажите ориентацию"), false;
      if (!form.country) return setError("Укажите страну"), false;
      if (!form.city.trim()) return setError("Укажите город"), false;
    }
    if (step === 2) {
      if (!form.height || parseInt(form.height) < 140 || parseInt(form.height) > 220) return setError("Укажите рост (140–220 см)"), false;
      if (!form.bodyType) return setError("Выберите телосложение"), false;
      if (!form.hairColor) return setError("Выберите цвет волос"), false;
      if (!form.eyeColor) return setError("Выберите цвет глаз"), false;
    }
    if (step === 5 && photoFiles.length < 2) {
      return setError("Добавь минимум 2 фото"), false;
    }
    return true;
  }

  function next() {
    if (!validateStep()) return;
    setStep((s) => s + 1);
  }
  function back() {
    setError("");
    setStep((s) => s - 1);
  }

  function getPendingUsername(): string {
    const match = document.cookie.match(/(?:^|; )pending_username=([^;]*)/);
    return match ? decodeURIComponent(match[1]) : "";
  }

  async function submit() {
    if (!validateStep()) return;
    setLoading(true);
    setError("");
    try {
      const pendingUsername = getPendingUsername();
      const res = await saveProfile({
        username: pendingUsername,
        displayName: form.displayName,
        birthDate,
        gender: form.gender,
        orientation: form.orientation,
        height: form.height ? parseInt(form.height) : null,
        bodyType: form.bodyType,
        hairColor: resolvedHairColor,
        eyeColor: resolvedEyeColor,
        ethnicity: resolvedEthnicity,
        hasTattoos: form.hasTattoos,
        hasPiercings: form.hasPiercings,
        lookingFor: form.lookingFor,
        interests: form.interests,
        bio: form.bio,
        smoking: form.smoking,
        alcohol: form.alcohol,
        sport: form.sport,
        languages: form.languages,
        dayMode: form.dayMode,
        city: form.city,
        country: form.country,
        prefGenders: form.prefGenders,
        prefAgeMin: form.prefAgeMin,
        prefAgeMax: form.prefAgeMax,
        prefBodyTypes: form.prefBodyTypes,
        prefHairColors: form.prefHairColors,
      });
      if (res.error) {
        setError(res.error);
        return;
      }
      const fd = new FormData();
      photoFiles.forEach((f) => fd.append("photos", f));
      const up = await fetch("/api/upload?mode=onboarding", { method: "POST", body: fd });
      if (!up.ok) {
        setError("Ошибка загрузки фото. Попробуй ещё раз.");
        return;
      }
      // Clear the pending username cookie
      document.cookie = "pending_username=; path=/; max-age=0";
      router.push("/feed");
    } catch {
      setError("Произошла ошибка. Попробуй ещё раз.");
    } finally {
      setLoading(false);
    }
  }

  const progress = ((step - 1) / TOTAL_STEPS) * 100;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#0A0A14" }}
    >
      {/* Top bar */}
      <div className="px-5 sm:px-8 py-4 flex items-center justify-between border-b border-white/[0.05]">
        <Link href="/" className="flex items-center gap-2">
          <LogoIcon size={26} />
          <span className="text-sm font-bold">
            <span className="text-white">Vis</span>
            <span className="vm-gradient-text">Match</span>
          </span>
        </Link>
        <span className="text-xs text-gray-600">
          Шаг {step} из {TOTAL_STEPS}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1" style={{ background: "rgba(255,255,255,0.05)" }}>
        <motion.div
          className="h-full"
          style={{ background: "linear-gradient(90deg,#D946EF,#8B5CF6)" }}
          animate={{ width: `${progress + 25}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      {/* Content */}
      <div className="flex-1 flex items-start justify-center px-4 sm:px-8 py-10">
        <div className="w-full max-w-lg">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.28 }}
            >
              {/* Step header */}
              <div className="mb-8">
                <div className="flex gap-1 mb-3">
                  {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                    <div
                      key={i}
                      className="h-1.5 flex-1 rounded-full transition-all duration-300"
                      style={{
                        background:
                          i < step
                            ? "linear-gradient(90deg,#D946EF,#8B5CF6)"
                            : "rgba(255,255,255,0.07)",
                      }}
                    />
                  ))}
                </div>
                <h1 className="text-2xl font-bold text-white">{STEP_TITLES[step - 1]}</h1>
              </div>

              {/* ── STEP 1 ─ Basic Info ── */}
              {step === 1 && (
                <div className="flex flex-col gap-5">
                  <Input
                    label="Как тебя зовут?"
                    placeholder="Алексей"
                    value={form.displayName}
                    onChange={(e) => set("displayName", e.target.value)}
                    maxLength={40}
                    required
                  />
                  <div>
                    <label className="block text-xs text-gray-400 mb-1.5">Дата рождения</label>
                    <div className="flex gap-2">
                      <select
                        value={form.birthDay}
                        onChange={(e) => set("birthDay", e.target.value)}
                        className="flex-1 rounded-xl px-3 py-3 text-sm text-white outline-none appearance-none"
                        style={SELECT_STYLE}
                      >
                        <option value="" style={{ background: "#0A0A14" }}>День</option>
                        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                          <option key={d} value={String(d)} style={{ background: "#0A0A14" }}>{d}</option>
                        ))}
                      </select>
                      <select
                        value={form.birthMonth}
                        onChange={(e) => set("birthMonth", e.target.value)}
                        className="flex-[1.6] rounded-xl px-3 py-3 text-sm text-white outline-none appearance-none"
                        style={SELECT_STYLE}
                      >
                        <option value="" style={{ background: "#0A0A14" }}>Месяц</option>
                        {["Январь","Февраль","Март","Апрель","Май","Июнь",
                          "Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"].map((m, i) => (
                          <option key={i + 1} value={String(i + 1)} style={{ background: "#0A0A14" }}>{m}</option>
                        ))}
                      </select>
                      <select
                        value={form.birthYear}
                        onChange={(e) => set("birthYear", e.target.value)}
                        className="flex-[1.2] rounded-xl px-3 py-3 text-sm text-white outline-none appearance-none"
                        style={SELECT_STYLE}
                      >
                        <option value="" style={{ background: "#0A0A14" }}>Год</option>
                        {Array.from(
                          { length: new Date().getFullYear() - 1924 },
                          (_, i) => new Date().getFullYear() - 18 - i
                        ).map((y) => (
                          <option key={y} value={String(y)} style={{ background: "#0A0A14" }}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <RadioGroup
                    label="Пол"
                    options={GENDERS}
                    value={form.gender}
                    onChange={(v) => set("gender", v)}
                  />
                  <RadioGroup
                    label="Ориентация"
                    options={ORIENTATIONS}
                    value={form.orientation}
                    onChange={(v) => set("orientation", v)}
                  />
                  <div>
                    <label className="block text-xs text-gray-400 mb-1.5">Страна</label>
                    <select
                      value={form.country}
                      onChange={(e) => set("country", e.target.value)}
                      className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none appearance-none"
                      style={SELECT_STYLE}
                      required
                    >
                      <option value="" style={{ background: "#0A0A14" }}>Выбери страну</option>
                      {COUNTRIES.map(({ code, name }) => (
                        <option key={code} value={code} style={{ background: "#0A0A14" }}>{name}</option>
                      ))}
                    </select>
                  </div>
                  <CityAutocomplete
                    value={form.city}
                    onChange={(v) => set("city", v)}
                    countryCode={form.country}
                    label="Город"
                  />
                </div>
              )}

              {/* ── STEP 2 ─ Appearance ── */}
              {step === 2 && (
                <div className="flex flex-col gap-5">
                  <Input
                    label="Рост (см)"
                    type="number"
                    placeholder="175"
                    min={140}
                    max={220}
                    value={form.height}
                    onChange={(e) => set("height", e.target.value)}
                  />
                  <RadioGroup
                    label="Телосложение"
                    options={BODY_TYPES}
                    value={form.bodyType}
                    onChange={(v) => set("bodyType", v)}
                  />
                  <div>
                    <p className="text-xs text-gray-400 mb-2">Цвет волос</p>
                    <div className="flex flex-wrap gap-2">
                      {HAIR_COLORS.map(({ label, dot }) => (
                        <Chip
                          key={label}
                          label={label}
                          selected={form.hairColor === label}
                          onClick={() => set("hairColor", label)}
                          dot={dot}
                        />
                      ))}
                    </div>
                    {form.hairColor === "Другой" && (
                      <div className="mt-3">
                        <Input
                          label="Укажи цвет волос"
                          placeholder="например, розовые"
                          value={form.hairColorCustom}
                          onChange={(e) => set("hairColorCustom", e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-2">Цвет глаз</p>
                    <div className="flex flex-wrap gap-2">
                      {EYE_COLORS.map(({ label, dot }) => (
                        <Chip
                          key={label}
                          label={label}
                          selected={form.eyeColor === label}
                          onClick={() => set("eyeColor", label)}
                          dot={dot}
                        />
                      ))}
                    </div>
                    {form.eyeColor === "Другой" && (
                      <div className="mt-3">
                        <Input
                          label="Укажи цвет глаз"
                          placeholder="например, янтарные"
                          value={form.eyeColorCustom}
                          onChange={(e) => set("eyeColorCustom", e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-2">Этническая принадлежность (необязательно)</p>
                    <div className="flex flex-wrap gap-2">
                      {ETHNICITIES.map((opt) => (
                        <Chip
                          key={opt}
                          label={opt}
                          selected={form.ethnicity === opt}
                          onClick={() => set("ethnicity", opt)}
                        />
                      ))}
                    </div>
                    {form.ethnicity === "Другое" && (
                      <div className="mt-3">
                        <Input
                          label="Укажи этническую принадлежность"
                          placeholder="например, смешанная"
                          value={form.ethnicityCustom}
                          onChange={(e) => set("ethnicityCustom", e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                  <Toggle
                    label="Есть тату"
                    value={form.hasTattoos}
                    onChange={(v) => set("hasTattoos", v)}
                  />
                  <Toggle
                    label="Есть пирсинг"
                    value={form.hasPiercings}
                    onChange={(v) => set("hasPiercings", v)}
                  />
                </div>
              )}

              {/* ── STEP 3 ─ Goals ── */}
              {step === 3 && (
                <div className="flex flex-col gap-5">
                  <div>
                    <p className="text-xs text-gray-400 mb-2">
                      Что ты ищешь? <span className="text-gray-600">(можно несколько)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {LOOKING_FOR.map((opt) => (
                        <Chip
                          key={opt}
                          label={opt}
                          selected={form.lookingFor.includes(opt)}
                          onClick={() => toggleArr("lookingFor", opt)}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-2">
                      Интересы <span className="text-gray-600">(необязательно)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {INTERESTS.map((opt) => (
                        <Chip
                          key={opt}
                          label={opt}
                          selected={form.interests.includes(opt)}
                          onClick={() => toggleArr("interests", opt)}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1.5">
                      О себе <span className="text-gray-600">(необязательно)</span>
                    </label>
                    <textarea
                      value={form.bio}
                      onChange={(e) => set("bio", e.target.value)}
                      placeholder="Напиши несколько слов о себе..."
                      rows={3}
                      maxLength={300}
                      className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none resize-none transition-colors"
                      style={{
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.08)",
                      }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = "rgba(217,70,239,0.45)")}
                      onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
                    />
                  </div>

                  {/* Lifestyle — all optional, adds social depth */}
                  <RadioGroup label="Курение (необязательно)" options={SMOKING_OPTS} value={form.smoking} onChange={(v) => set("smoking", v)} />
                  <RadioGroup label="Алкоголь (необязательно)" options={ALCOHOL_OPTS} value={form.alcohol} onChange={(v) => set("alcohol", v)} />
                  <RadioGroup label="Спорт (необязательно)" options={SPORT_OPTS} value={form.sport} onChange={(v) => set("sport", v)} />
                  <RadioGroup label="Режим дня (необязательно)" options={DAYMODE_OPTS} value={form.dayMode} onChange={(v) => set("dayMode", v)} />
                  <div>
                    <p className="text-xs text-gray-400 mb-2">
                      Языки <span className="text-gray-600">(необязательно)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {LANGUAGES.map((opt) => (
                        <Chip
                          key={opt}
                          label={opt}
                          selected={form.languages.includes(opt)}
                          onClick={() => {
                            const arr = form.languages;
                            set("languages", arr.includes(opt) ? arr.filter((x) => x !== opt) : [...arr, opt]);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── STEP 4 ─ Preferences ── */}
              {step === 4 && (
                <div className="flex flex-col gap-5">
                  <div>
                    <p className="text-xs text-gray-400 mb-2">
                      Кто тебе нравится? <span className="text-gray-600">(можно несколько)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {PREF_GENDERS.map(({ value, label }) => (
                        <Chip
                          key={value}
                          label={label}
                          selected={form.prefGenders.includes(value)}
                          onClick={() => {
                            const arr = form.prefGenders;
                            set("prefGenders", arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value]);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-2">Возраст партнёра</p>
                    <div className="flex items-end gap-3">
                      <div className="flex-1">
                        <label className="block text-xs text-gray-500 mb-1.5">От</label>
                        <input
                          type="number"
                          min={18}
                          max={form.prefAgeMax - 1}
                          value={form.prefAgeMin}
                          onChange={(e) => set("prefAgeMin", Math.max(18, Math.min(+e.target.value, form.prefAgeMax - 1)))}
                          className="w-full rounded-xl px-3 py-2.5 text-sm text-white text-center outline-none"
                          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                          onFocus={(e) => (e.currentTarget.style.borderColor = "rgba(217,70,239,0.45)")}
                          onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
                        />
                      </div>
                      <span className="text-gray-600 text-sm pb-2.5">—</span>
                      <div className="flex-1">
                        <label className="block text-xs text-gray-500 mb-1.5">До</label>
                        <input
                          type="number"
                          min={form.prefAgeMin + 1}
                          max={80}
                          value={form.prefAgeMax}
                          onChange={(e) => set("prefAgeMax", Math.min(80, Math.max(+e.target.value, form.prefAgeMin + 1)))}
                          className="w-full rounded-xl px-3 py-2.5 text-sm text-white text-center outline-none"
                          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                          onFocus={(e) => (e.currentTarget.style.borderColor = "rgba(217,70,239,0.45)")}
                          onBlur={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-2">
                      Телосложение <span className="text-gray-600">(необязательно)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {PREF_BODY_TYPES.map((bt) => (
                        <Chip
                          key={bt}
                          label={bt}
                          selected={form.prefBodyTypes.includes(bt)}
                          onClick={() => {
                            const arr = form.prefBodyTypes;
                            set("prefBodyTypes", arr.includes(bt) ? arr.filter((x) => x !== bt) : [...arr, bt]);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 mb-2">
                      Цвет волос <span className="text-gray-600">(необязательно)</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {PREF_HAIR_COLORS.map((hc) => (
                        <Chip
                          key={hc}
                          label={hc}
                          selected={form.prefHairColors.includes(hc)}
                          onClick={() => {
                            const arr = form.prefHairColors;
                            set("prefHairColors", arr.includes(hc) ? arr.filter((x) => x !== hc) : [...arr, hc]);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── STEP 5 ─ Photos ── */}
              {step === 5 && (
                <div className="flex flex-col gap-5">
                  <p className="text-sm text-gray-400">
                    Добавь минимум 2 фото, чтобы другие могли тебя найти. Убедись, что лицо хорошо видно.
                  </p>

                  {/* Upload area */}
                  <label
                    className="flex flex-col items-center justify-center gap-3 py-10 rounded-2xl border-2 border-dashed cursor-pointer transition-colors"
                    style={{ borderColor: "rgba(217,70,239,0.3)" }}
                  >
                    <Camera size={32} className="text-fuchsia-400" />
                    <div className="text-center">
                      <p className="text-sm text-gray-300 font-medium">Нажми для загрузки фото</p>
                      <p className="text-xs text-gray-600 mt-1">JPG, PNG · до 6 фото · 18+</p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handlePhotos}
                    />
                  </label>

                  {/* Preview grid */}
                  {photoPreviews.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {photoPreviews.map((src, i) => (
                        <div
                          key={i}
                          className="aspect-square rounded-xl overflow-hidden relative"
                          style={{ background: "rgba(255,255,255,0.05)" }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt={`Фото ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {i === 0 && (
                            <span
                              className="absolute bottom-1 left-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white"
                              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                            >
                              Главное
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removePhoto(i)}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 flex items-center justify-center text-white text-xs leading-none"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-xs text-gray-600">
                    {photoFiles.length} / 6 фото выбрано
                    {photoFiles.length < 2 && (
                      <span className="text-fuchsia-500 ml-1">· нужно минимум 2</span>
                    )}
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {error && (
            <p className="text-red-400 text-sm mt-4 text-center">{error}</p>
          )}

          {/* Navigation */}
          <div className={`flex mt-8 gap-3 ${step > 1 ? "justify-between" : "justify-end"}`}>
            {step > 1 && (
              <button
                type="button"
                onClick={back}
                className="flex items-center gap-1.5 px-5 py-3 rounded-xl border border-white/10 text-gray-300 hover:text-white hover:border-white/25 transition-colors text-sm"
              >
                <ArrowLeft size={15} />
                Назад
              </button>
            )}
            {step < TOTAL_STEPS ? (
              <button
                type="button"
                onClick={next}
                className="vm-gradient-btn flex items-center gap-2 px-7 py-3 rounded-xl text-white font-semibold text-sm"
              >
                Далее
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={loading}
                className="vm-gradient-btn flex items-center gap-2 px-7 py-3 rounded-xl text-white font-semibold text-sm"
              >
                {loading ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <>
                    <Check size={15} />
                    Завершить
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
