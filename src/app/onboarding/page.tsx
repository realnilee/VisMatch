"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, ArrowLeft, Check, Loader2, Camera } from "lucide-react";
import Link from "next/link";
import { LogoIcon } from "@/components/landing/LogoIcon";
import { saveProfile } from "@/server/actions/onboarding";

// ── Types ──────────────────────────────────────────────────────────
interface FormData {
  displayName: string;
  birthDate: string;
  gender: string;
  orientation: string;
  height: string;
  bodyType: string;
  hairColor: string;
  eyeColor: string;
  ethnicity: string;
  hasTattoos: boolean;
  hasPiercings: boolean;
  lookingFor: string[];
  interests: string[];
  bio: string;
  city: string;
}

const INITIAL: FormData = {
  displayName: "",
  birthDate: "",
  gender: "",
  orientation: "",
  height: "",
  bodyType: "",
  hairColor: "",
  eyeColor: "",
  ethnicity: "",
  hasTattoos: false,
  hasPiercings: false,
  lookingFor: [],
  interests: [],
  bio: "",
  city: "",
};

// ── Options ────────────────────────────────────────────────────────
const GENDERS = ["Мужской", "Женский", "Небинарный", "Другой"];
const ORIENTATIONS = ["Гетеро", "Гей/Лесби", "Би", "Другое"];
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
const INTERESTS = [
  "Спорт", "Музыка", "Кино", "Путешествия", "Игры",
  "Кулинария", "Чтение", "Танцы", "Фото", "Мода",
  "Природа", "Фитнес", "Технологии", "Искусство",
];

const TOTAL_STEPS = 4;
const STEP_TITLES = ["Расскажи о себе", "Твоя внешность", "Цели и интересы", "Фото профиля"];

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

  const set = (field: keyof FormData, value: unknown) =>
    setForm((f) => ({ ...f, [field]: value }));

  const toggleArr = (field: "lookingFor" | "interests", val: string) => {
    const arr = form[field];
    set(field, arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  function handlePhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 6);
    setPhotoFiles(files);
    setPhotoPreviews(files.map((f) => URL.createObjectURL(f)));
  }

  function validateStep() {
    setError("");
    if (step === 1) {
      if (!form.displayName.trim()) return setError("Введите имя"), false;
      if (!form.birthDate) return setError("Укажите дату рождения"), false;
      const age = (Date.now() - new Date(form.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000);
      if (age < 18) return setError("Тебе должно быть 18+"), false;
      if (!form.gender) return setError("Укажите пол"), false;
      if (!form.orientation) return setError("Укажите ориентацию"), false;
    }
    if (step === 4 && photoFiles.length < 2) {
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

  async function submit() {
    if (!validateStep()) return;
    setLoading(true);
    const res = await saveProfile({
      displayName: form.displayName,
      birthDate: form.birthDate,
      gender: form.gender,
      orientation: form.orientation,
      height: form.height ? parseInt(form.height) : null,
      bodyType: form.bodyType,
      hairColor: form.hairColor,
      eyeColor: form.eyeColor,
      ethnicity: form.ethnicity,
      hasTattoos: form.hasTattoos,
      hasPiercings: form.hasPiercings,
      lookingFor: form.lookingFor,
      interests: form.interests,
      bio: form.bio,
      city: form.city,
    });
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      router.push("/feed");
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
                  <Input
                    label="Дата рождения"
                    type="date"
                    value={form.birthDate}
                    onChange={(e) => set("birthDate", e.target.value)}
                    max={new Date(Date.now() - 18 * 365.25 * 24 * 3600 * 1000)
                      .toISOString()
                      .slice(0, 10)}
                    required
                  />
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
                  </div>
                  <RadioGroup
                    label="Этническая принадлежность (необязательно)"
                    options={ETHNICITIES}
                    value={form.ethnicity}
                    onChange={(v) => set("ethnicity", v)}
                  />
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
                  <Input
                    label="Город (необязательно)"
                    placeholder="Москва"
                    value={form.city}
                    onChange={(e) => set("city", e.target.value)}
                  />
                </div>
              )}

              {/* ── STEP 4 ─ Photos ── */}
              {step === 4 && (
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

          {/* Error */}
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
                    Готово!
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
