"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { FileText, Lock, RotateCcw, ScrollText, Shield, BookOpen, Users } from "lucide-react";
import type { LucideProps } from "lucide-react";

// String identifiers so server components can pass the icon without crossing the
// "no functions across RSC→Client boundary" constraint in React 19.
type IconName = "FileText" | "Lock" | "RotateCcw" | "ScrollText" | "Shield" | "BookOpen" | "Users";

const ICON_MAP: Record<IconName, React.FC<LucideProps>> = {
  FileText, Lock, RotateCcw, ScrollText, Shield, BookOpen, Users,
};

type Section = {
  title: string;
  content: ReactNode;
};

type Props = {
  title: string;
  subtitle?: string;
  icon?: IconName;
  accent?: string;
  sections: Section[];
};

const cardVariant = {
  hidden:  { opacity: 0, y: 18 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { type: "spring" as const, damping: 22, stiffness: 220, delay: i * 0.06 },
  }),
};

export function LegalPageLayout({ title, subtitle, icon, accent = "#D946EF", sections }: Props) {
  const Icon = icon ? ICON_MAP[icon] : null;
  const accentGlow = `rgba(${hexToRgb(accent)},0.12)`;
  const accentBorder = `rgba(${hexToRgb(accent)},0.28)`;
  const accentBar = `linear-gradient(180deg,${accent},${shiftHue(accent)})`;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>
      {/* Hero */}
      <section className="relative pt-32 pb-14 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
            width: "600px", height: "300px",
            background: `radial-gradient(ellipse, ${accentGlow} 0%, transparent 70%)`,
            filter: "blur(60px)",
          }} />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", damping: 22, stiffness: 200 }}
          className="relative z-10 flex flex-col items-center"
        >
          {Icon && (
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
              style={{ background: `rgba(${hexToRgb(accent)},0.1)`, border: `1px solid ${accentBorder}` }}>
              <Icon size={24} style={{ color: accent }} />
            </div>
          )}
          <h1 className="text-4xl font-bold text-white mb-3">{title}</h1>
          {subtitle && <p className="text-gray-500 text-sm">{subtitle}</p>}
        </motion.div>
      </section>

      {/* Sections */}
      <section className="px-5 pb-24 max-w-2xl mx-auto space-y-4">
        {sections.map((s, i) => (
          <motion.div
            key={s.title}
            custom={i}
            variants={cardVariant}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-40px" }}
            className="rounded-2xl p-6"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <h2 className="text-white font-semibold mb-3 flex items-center gap-2">
              <span className="w-1.5 h-5 rounded-full inline-block shrink-0"
                style={{ background: accentBar }} />
              {s.title}
            </h2>
            <div className="text-gray-400 text-sm leading-relaxed">{s.content}</div>
          </motion.div>
        ))}
      </section>
    </div>
  );
}

// ── Minimal hex helpers ──────────────────────────────────────────────────────
function hexToRgb(hex: string): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `${r},${g},${b}`;
}
function shiftHue(hex: string): string {
  // Returns the violet "pair" colour for gradient bars
  const map: Record<string, string> = {
    "#D946EF": "#8B5CF6",
    "#f59e0b": "#ef4444",
    "#3B82F6": "#6366F1",
    "#10B981": "#059669",
  };
  return map[hex] ?? "#8B5CF6";
}
