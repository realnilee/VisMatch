"use client";

import { useState } from "react";
import { SlidersHorizontal, X, ChevronDown, ChevronUp } from "lucide-react";

const BODY_TYPES = ["slim", "average", "athletic", "curvy", "plus"];
const BODY_TYPE_LABELS: Record<string, string> = { slim: "Стройное", average: "Среднее", athletic: "Спортивное", curvy: "Пышное", plus: "Plus size" };
const HAIR_COLORS = ["black", "brown", "blonde", "red", "gray", "other"];
const HAIR_LABELS: Record<string, string> = { black: "Чёрные", brown: "Каштановые", blonde: "Светлые", red: "Рыжие", gray: "Седые", other: "Другие" };
const HAIR_DOTS: Record<string, string> = { black: "#1a1a1a", brown: "#6b3a2a", blonde: "#f5d78e", red: "#c0392b", gray: "#9ca3af", other: "#a78bfa" };
const EYE_COLORS = ["brown", "blue", "green", "hazel", "gray"];
const EYE_LABELS: Record<string, string> = { brown: "Карие", blue: "Голубые", green: "Зелёные", hazel: "Ореховые", gray: "Серые" };
const EYE_DOTS: Record<string, string> = { brown: "#6b3a2a", blue: "#60a5fa", green: "#34d399", hazel: "#78716c", gray: "#9ca3af" };
const GENDERS = ["male", "female", "nonbinary", "other"];
const GENDER_LABELS: Record<string, string> = { male: "Мужчины", female: "Женщины", nonbinary: "Небинарные", other: "Другие" };

export type FilterState = {
  genders: string[];
  bodyTypes: string[];
  hairColors: string[];
  eyeColors: string[];
  ageMin: number;
  ageMax: number;
  heightMin: number;
  heightMax: number;
  hasTattoos: boolean | null;
  hasPiercings: boolean | null;
};

type Props = {
  onChange: (filters: FilterState) => void;
};

function toggle<T>(arr: T[], val: T): T[] {
  return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
}

export function FeedFilters({ onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ appearance: true });
  const [filters, setFilters] = useState<FilterState>({
    genders: [],
    bodyTypes: [],
    hairColors: [],
    eyeColors: [],
    ageMin: 18,
    ageMax: 60,
    heightMin: 140,
    heightMax: 220,
    hasTattoos: null,
    hasPiercings: null,
  });

  function update(patch: Partial<FilterState>) {
    const next = { ...filters, ...patch };
    setFilters(next);
    onChange(next);
  }

  const activeCount = [
    filters.genders.length,
    filters.bodyTypes.length,
    filters.hairColors.length,
    filters.eyeColors.length,
    filters.hasTattoos !== null ? 1 : 0,
    filters.hasPiercings !== null ? 1 : 0,
    filters.ageMin > 18 || filters.ageMax < 60 ? 1 : 0,
    filters.heightMin > 140 || filters.heightMax < 220 ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all"
        style={{
          background: activeCount > 0 ? "linear-gradient(135deg, rgba(217,70,239,0.25), rgba(139,92,246,0.25))" : "rgba(255,255,255,0.05)",
          border: `1px solid ${activeCount > 0 ? "rgba(217,70,239,0.5)" : "rgba(255,255,255,0.1)"}`,
          color: activeCount > 0 ? "#f0abfc" : "#9ca3af",
        }}
      >
        <SlidersHorizontal size={16} />
        Фильтры
        {activeCount > 0 && (
          <span className="w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold" style={{ background: "rgba(217,70,239,0.8)", color: "white" }}>
            {activeCount}
          </span>
        )}
      </button>

      {/* Drawer */}
      {open && (
        <div className="fixed inset-0 z-40 flex">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />

          {/* Panel */}
          <div
            className="relative ml-auto w-full max-w-sm h-full overflow-y-auto"
            style={{ background: "#0D0D1A", borderLeft: "1px solid rgba(255,255,255,0.07)" }}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4" style={{ background: "#0D0D1A", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <span className="text-white font-semibold">Фильтры поиска</span>
              <button onClick={() => setOpen(false)}>
                <X size={20} className="text-gray-400" />
              </button>
            </div>

            <div className="p-5 space-y-6">
              {/* Возраст */}
              <Section label="Возраст" id="age" expanded={expanded} setExpanded={setExpanded}>
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1.5">От</label>
                    <input
                      type="number"
                      min={18}
                      max={filters.ageMax - 1}
                      value={filters.ageMin}
                      onChange={(e) => update({ ageMin: Math.max(18, Math.min(+e.target.value, filters.ageMax - 1)) })}
                      className="w-full rounded-xl px-3 py-2.5 text-sm text-white text-center outline-none"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
                    />
                  </div>
                  <span className="text-gray-600 text-sm pb-2.5">—</span>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1.5">До</label>
                    <input
                      type="number"
                      min={filters.ageMin + 1}
                      max={80}
                      value={filters.ageMax}
                      onChange={(e) => update({ ageMax: Math.min(80, Math.max(+e.target.value, filters.ageMin + 1)) })}
                      className="w-full rounded-xl px-3 py-2.5 text-sm text-white text-center outline-none"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
                    />
                  </div>
                </div>
              </Section>

              {/* Рост */}
              <Section label="Рост (см)" id="height" expanded={expanded} setExpanded={setExpanded}>
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1.5">От</label>
                    <input
                      type="number"
                      min={140}
                      max={filters.heightMax - 1}
                      value={filters.heightMin}
                      onChange={(e) => update({ heightMin: Math.max(140, Math.min(+e.target.value, filters.heightMax - 1)) })}
                      className="w-full rounded-xl px-3 py-2.5 text-sm text-white text-center outline-none"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
                    />
                  </div>
                  <span className="text-gray-600 text-sm pb-2.5">—</span>
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1.5">До</label>
                    <input
                      type="number"
                      min={filters.heightMin + 1}
                      max={220}
                      value={filters.heightMax}
                      onChange={(e) => update({ heightMax: Math.min(220, Math.max(+e.target.value, filters.heightMin + 1)) })}
                      className="w-full rounded-xl px-3 py-2.5 text-sm text-white text-center outline-none"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
                    />
                  </div>
                </div>
              </Section>

              {/* Пол */}
              <Section label="Пол" id="gender" expanded={expanded} setExpanded={setExpanded}>
                <div className="flex flex-wrap gap-2">
                  {GENDERS.map((g) => (
                    <Chip key={g} active={filters.genders.includes(g)} onClick={() => update({ genders: toggle(filters.genders, g) })}>
                      {GENDER_LABELS[g]}
                    </Chip>
                  ))}
                </div>
              </Section>

              {/* Телосложение */}
              <Section label="Телосложение" id="body" expanded={expanded} setExpanded={setExpanded}>
                <div className="flex flex-wrap gap-2">
                  {BODY_TYPES.map((bt) => (
                    <Chip key={bt} active={filters.bodyTypes.includes(bt)} onClick={() => update({ bodyTypes: toggle(filters.bodyTypes, bt) })}>
                      {BODY_TYPE_LABELS[bt]}
                    </Chip>
                  ))}
                </div>
              </Section>

              {/* Цвет волос */}
              <Section label="Цвет волос" id="hair" expanded={expanded} setExpanded={setExpanded}>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((hc) => (
                    <button
                      key={hc}
                      onClick={() => update({ hairColors: toggle(filters.hairColors, hc) })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all"
                      style={{
                        background: filters.hairColors.includes(hc) ? "rgba(217,70,239,0.2)" : "rgba(255,255,255,0.05)",
                        border: `1px solid ${filters.hairColors.includes(hc) ? "rgba(217,70,239,0.6)" : "rgba(255,255,255,0.1)"}`,
                        color: filters.hairColors.includes(hc) ? "#f0abfc" : "#9ca3af",
                      }}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ background: HAIR_DOTS[hc], border: "1px solid rgba(255,255,255,0.2)" }} />
                      {HAIR_LABELS[hc]}
                    </button>
                  ))}
                </div>
              </Section>

              {/* Цвет глаз */}
              <Section label="Цвет глаз" id="eyes" expanded={expanded} setExpanded={setExpanded}>
                <div className="flex flex-wrap gap-2">
                  {EYE_COLORS.map((ec) => (
                    <button
                      key={ec}
                      onClick={() => update({ eyeColors: toggle(filters.eyeColors, ec) })}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all"
                      style={{
                        background: filters.eyeColors.includes(ec) ? "rgba(217,70,239,0.2)" : "rgba(255,255,255,0.05)",
                        border: `1px solid ${filters.eyeColors.includes(ec) ? "rgba(217,70,239,0.6)" : "rgba(255,255,255,0.1)"}`,
                        color: filters.eyeColors.includes(ec) ? "#f0abfc" : "#9ca3af",
                      }}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ background: EYE_DOTS[ec], border: "1px solid rgba(255,255,255,0.2)" }} />
                      {EYE_LABELS[ec]}
                    </button>
                  ))}
                </div>
              </Section>

              {/* Особенности */}
              <Section label="Особенности" id="features" expanded={expanded} setExpanded={setExpanded}>
                <div className="space-y-2">
                  <TriToggle
                    label="Татуировки"
                    value={filters.hasTattoos}
                    onChange={(v) => update({ hasTattoos: v })}
                  />
                  <TriToggle
                    label="Пирсинг"
                    value={filters.hasPiercings}
                    onChange={(v) => update({ hasPiercings: v })}
                  />
                </div>
              </Section>

              {/* Reset */}
              {activeCount > 0 && (
                <button
                  onClick={() => {
                    const def: FilterState = { genders: [], bodyTypes: [], hairColors: [], eyeColors: [], ageMin: 18, ageMax: 60, heightMin: 140, heightMax: 220, hasTattoos: null, hasPiercings: null };
                    setFilters(def);
                    onChange(def);
                  }}
                  className="w-full py-2.5 rounded-xl text-sm text-red-400 transition-all"
                  style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.25)" }}
                >
                  Сбросить фильтры
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Section({ label, id, expanded, setExpanded, children }: { label: string; id: string; expanded: Record<string, boolean>; setExpanded: React.Dispatch<React.SetStateAction<Record<string, boolean>>>; children: React.ReactNode }) {
  const isOpen = expanded[id] !== false;
  return (
    <div>
      <button className="flex items-center justify-between w-full mb-3" onClick={() => setExpanded((e) => ({ ...e, [id]: !isOpen }))}>
        <span className="text-sm font-semibold text-white">{label}</span>
        {isOpen ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-500" />}
      </button>
      {isOpen && children}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1.5 rounded-full text-xs transition-all"
      style={{
        background: active ? "rgba(217,70,239,0.2)" : "rgba(255,255,255,0.05)",
        border: `1px solid ${active ? "rgba(217,70,239,0.6)" : "rgba(255,255,255,0.1)"}`,
        color: active ? "#f0abfc" : "#9ca3af",
      }}
    >
      {children}
    </button>
  );
}

function TriToggle({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean | null) => void }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-300">{label}</span>
      <div className="flex rounded-lg overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.1)" }}>
        {([null, true, false] as const).map((v, i) => (
          <button
            key={i}
            onClick={() => onChange(v)}
            className="px-3 py-1 text-xs transition-all"
            style={{
              background: value === v ? "rgba(217,70,239,0.3)" : "transparent",
              color: value === v ? "#f0abfc" : "#6b7280",
              borderRight: i < 2 ? "1px solid rgba(255,255,255,0.08)" : "none",
            }}
          >
            {v === null ? "Неважно" : v ? "Есть" : "Нет"}
          </button>
        ))}
      </div>
    </div>
  );
}
