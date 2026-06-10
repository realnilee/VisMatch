"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { SlidersHorizontal, X, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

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

const EMPTY_FILTERS: FilterState = {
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
};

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

function countActive(f: FilterState) {
  return [
    f.genders.length,
    f.bodyTypes.length,
    f.hairColors.length,
    f.eyeColors.length,
    f.hasTattoos !== null ? 1 : 0,
    f.hasPiercings !== null ? 1 : 0,
    f.ageMin > 18 || f.ageMax < 60 ? 1 : 0,
    f.heightMin > 140 || f.heightMax < 220 ? 1 : 0,
  ].reduce((a, b) => a + b, 0);
}

export function FeedFilters({ onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ age: true, gender: true });

  // Applied filters (shown in feed)
  const [applied, setApplied] = useState<FilterState>(EMPTY_FILTERS);
  // Draft filters (edited inside the sheet, not yet applied)
  const [draft, setDraft] = useState<FilterState>(EMPTY_FILTERS);

  const activeCount = countActive(applied);
  const draftCount = countActive(draft);

  // Open: copy applied → draft
  function handleOpen() {
    setDraft(applied);
    if (!mounted) setMounted(true);
    setOpen(true);
  }

  function handleClose() {
    setOpen(false);
  }

  function handleApply() {
    setApplied(draft);
    onChange(draft);
    setOpen(false);
  }

  function handleReset() {
    setDraft(EMPTY_FILTERS);
  }

  function update(patch: Partial<FilterState>) {
    setDraft((prev) => ({ ...prev, ...patch }));
  }

  const sheet = mounted ? createPortal(
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            className="fixed inset-0"
            style={{ zIndex: 60, background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
          />

          {/* Bottom sheet — full screen on mobile, side drawer on desktop (sm+) */}
          <motion.div
            key="sheet"
            className="fixed sm:inset-y-0 sm:right-0 bottom-0 left-0 right-0 flex flex-col"
            style={{
              zIndex: 61,
              maxHeight: "92dvh",
              background: "#0D0D1A",
              borderTop: "1px solid rgba(255,255,255,0.08)",
              borderLeft: "1px solid rgba(255,255,255,0.07)",
            }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 340, mass: 0.8 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* ── Header — never scrolls ── */}
            <div
              className="flex items-center justify-between px-5 py-4 shrink-0"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
            >
              <div className="flex items-center gap-2">
                <span className="text-white font-semibold">Фильтры поиска</span>
                {draftCount > 0 && (
                  <span className="w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-bold"
                    style={{ background: "rgba(217,70,239,0.8)", color: "white" }}>
                    {draftCount}
                  </span>
                )}
              </div>
              <button
                onClick={handleClose}
                className="w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-white/10 active:scale-90"
              >
                <X size={18} className="text-gray-400" />
              </button>
            </div>

            {/* ── Scrollable content ── */}
            <div
              className="flex-1 overflow-y-auto overscroll-contain"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              <div className="p-5 space-y-6">
                {/* Возраст */}
                <Section label="Возраст" id="age" expanded={expanded} setExpanded={setExpanded}>
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1.5">От</label>
                      <input
                        type="number"
                        min={18}
                        max={draft.ageMax - 1}
                        value={draft.ageMin}
                        onChange={(e) => update({ ageMin: Math.max(18, Math.min(+e.target.value, draft.ageMax - 1)) })}
                        className="w-full rounded-xl px-3 py-2.5 text-sm text-white text-center outline-none"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
                      />
                    </div>
                    <span className="text-gray-600 text-sm pb-2.5">—</span>
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1.5">До</label>
                      <input
                        type="number"
                        min={draft.ageMin + 1}
                        max={80}
                        value={draft.ageMax}
                        onChange={(e) => update({ ageMax: Math.min(80, Math.max(+e.target.value, draft.ageMin + 1)) })}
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
                        max={draft.heightMax - 1}
                        value={draft.heightMin}
                        onChange={(e) => update({ heightMin: Math.max(140, Math.min(+e.target.value, draft.heightMax - 1)) })}
                        className="w-full rounded-xl px-3 py-2.5 text-sm text-white text-center outline-none"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}
                      />
                    </div>
                    <span className="text-gray-600 text-sm pb-2.5">—</span>
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1.5">До</label>
                      <input
                        type="number"
                        min={draft.heightMin + 1}
                        max={220}
                        value={draft.heightMax}
                        onChange={(e) => update({ heightMax: Math.min(220, Math.max(+e.target.value, draft.heightMin + 1)) })}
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
                      <Chip key={g} active={draft.genders.includes(g)} onClick={() => update({ genders: toggle(draft.genders, g) })}>
                        {GENDER_LABELS[g]}
                      </Chip>
                    ))}
                  </div>
                </Section>

                {/* Телосложение */}
                <Section label="Телосложение" id="body" expanded={expanded} setExpanded={setExpanded}>
                  <div className="flex flex-wrap gap-2">
                    {BODY_TYPES.map((bt) => (
                      <Chip key={bt} active={draft.bodyTypes.includes(bt)} onClick={() => update({ bodyTypes: toggle(draft.bodyTypes, bt) })}>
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
                        onClick={() => update({ hairColors: toggle(draft.hairColors, hc) })}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all"
                        style={{
                          background: draft.hairColors.includes(hc) ? "rgba(217,70,239,0.2)" : "rgba(255,255,255,0.05)",
                          border: `1px solid ${draft.hairColors.includes(hc) ? "rgba(217,70,239,0.6)" : "rgba(255,255,255,0.1)"}`,
                          color: draft.hairColors.includes(hc) ? "#f0abfc" : "#9ca3af",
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
                        onClick={() => update({ eyeColors: toggle(draft.eyeColors, ec) })}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs transition-all"
                        style={{
                          background: draft.eyeColors.includes(ec) ? "rgba(217,70,239,0.2)" : "rgba(255,255,255,0.05)",
                          border: `1px solid ${draft.eyeColors.includes(ec) ? "rgba(217,70,239,0.6)" : "rgba(255,255,255,0.1)"}`,
                          color: draft.eyeColors.includes(ec) ? "#f0abfc" : "#9ca3af",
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
                      value={draft.hasTattoos}
                      onChange={(v) => update({ hasTattoos: v })}
                    />
                    <TriToggle
                      label="Пирсинг"
                      value={draft.hasPiercings}
                      onChange={(v) => update({ hasPiercings: v })}
                    />
                  </div>
                </Section>
              </div>
            </div>

            {/* ── Sticky bottom action bar ── */}
            <div
              className="shrink-0 flex gap-3 px-5 py-4"
              style={{
                borderTop: "1px solid rgba(255,255,255,0.06)",
                paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))",
                background: "#0D0D1A",
              }}
            >
              <button
                onClick={handleReset}
                disabled={draftCount === 0}
                className="vm-btn-ghost flex-1 py-3 rounded-xl text-sm font-medium disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Сбросить
              </button>
              <button
                onClick={handleApply}
                className="vm-gradient-btn flex-1 py-3 rounded-xl text-white text-sm font-semibold"
              >
                Применить{draftCount > 0 ? ` (${draftCount})` : ""}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  ) : null;

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={handleOpen}
        className="vm-btn-filter flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
        style={{
          background: activeCount > 0 ? "linear-gradient(135deg, rgba(217,70,239,0.25), rgba(139,92,246,0.25))" : "rgba(255,255,255,0.05)",
          border: `1px solid ${activeCount > 0 ? "rgba(217,70,239,0.5)" : "rgba(255,255,255,0.1)"}`,
          color: activeCount > 0 ? "#f0abfc" : "#9ca3af",
        }}
      >
        <SlidersHorizontal size={16} />
        Фильтры
        {activeCount > 0 && (
          <span className="w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold"
            style={{ background: "rgba(217,70,239,0.8)", color: "white" }}>
            {activeCount}
          </span>
        )}
      </button>

      {sheet}
    </>
  );
}

function Section({
  label, id, expanded, setExpanded, children,
}: {
  label: string;
  id: string;
  expanded: Record<string, boolean>;
  setExpanded: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  children: React.ReactNode;
}) {
  const isOpen = expanded[id] !== false;
  return (
    <div>
      <button
        className="flex items-center justify-between w-full mb-3"
        onClick={() => setExpanded((e) => ({ ...e, [id]: !isOpen }))}
      >
        <span className="text-sm font-semibold text-white">{label}</span>
        {isOpen
          ? <ChevronUp size={16} className="text-gray-500" />
          : <ChevronDown size={16} className="text-gray-500" />}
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
