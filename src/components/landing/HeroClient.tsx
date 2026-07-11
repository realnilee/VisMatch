"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { Heart, Shield, Flame, Crown } from "lucide-react";
import { LogoIcon } from "./LogoIcon";

const FEATURE_CHIPS = [
  { icon: Heart, label: "РЕАЛЬНЫЕ ЛЮДИ", sub: "Нет фейков и ботов" },
  { icon: Shield, label: "ПРИВАТНОСТЬ", sub: "Ваши данные под защитой" },
  { icon: Flame, label: "СТРАСТЬ БЕЗ ГРАНИЦ", sub: "Найди своё желание" },
  { icon: Crown, label: "ПРЕМИУМ ОПЫТ", sub: "Лучшие функции" },
];

const STATS = [
  ["50 000+", "участников"],
  ["3 000+", "мэтчей в день"],
  ["98%", "реальные люди"],
];

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0 },
};

export function HeroChips() {
  return (
    <motion.div
      className="flex flex-wrap gap-2 mb-8"
      initial="hidden"
      animate="show"
      variants={fadeUp}
      transition={{ delay: 0.1, duration: 0.5 }}
    >
      {FEATURE_CHIPS.map(({ icon: Icon, label }) => (
        <div
          key={label}
          className="flex items-center gap-1.5 vm-card rounded-full px-3 py-1.5"
        >
          <Icon size={11} className="text-fuchsia-400 shrink-0" />
          <p className="text-[10px] font-semibold text-white/70 tracking-widest">{label}</p>
        </div>
      ))}
    </motion.div>
  );
}

export function HeroText() {
  return (
    <div>
      <motion.div className="flex items-center gap-3 mb-7" initial="hidden" animate="show" variants={fadeUp} transition={{ delay: 0.22, duration: 0.6 }}>
        <LogoIcon size={52} />
        <div>
          <p style={{ fontSize: "clamp(1.1rem, 1.5vw, 1.5rem)" }} className="font-bold tracking-tight">
            <span className="text-white">Vis</span>
            <span className="vm-gradient-text">Match</span>
          </p>
          <p className="text-[11px] text-gray-500 tracking-[0.18em] uppercase mt-0.5">
            Больше чем знакомства&nbsp;&nbsp;|&nbsp;&nbsp;18+
          </p>
        </div>
      </motion.div>

      <motion.h1
        style={{
          fontSize: "clamp(2.8rem, 6vw, 11rem)",
          lineHeight: 1.02,
          letterSpacing: "-0.02em",
          marginBottom: "1.5rem",
          textWrap: "balance",
        } as React.CSSProperties}
        className="font-extrabold"
        initial="hidden"
        animate="show"
        variants={fadeUp}
        transition={{ delay: 0.34, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <span style={{ background: "linear-gradient(130deg, #F472B6 0%, #D946EF 48%, #8B5CF6 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
          БОЛЬШЕ ЧЕМ
        </span>
        <br />
        <span className="text-white">ЗНАКОМСТВА</span>
      </motion.h1>

      <motion.p
        style={{ fontSize: "clamp(0.95rem, 1.2vw, 1.2rem)" }}
        className="text-gray-400 mb-9 max-w-[42ch] leading-[1.7]"
        initial="hidden"
        animate="show"
        variants={fadeUp}
        transition={{ delay: 0.46, duration: 0.55, ease: "easeOut" }}
      >
        VisMatch — место, где желания встречаются.{" "}
        Знакомься, общайся, наслаждайся.
      </motion.p>

      <motion.div
        className="flex flex-wrap gap-3"
        initial="hidden"
        animate="show"
        variants={fadeUp}
        transition={{ delay: 0.58, duration: 0.55, ease: "easeOut" }}
      >
        <Link
          href="/register"
          className="vm-gradient-btn inline-flex items-center gap-2 text-white font-semibold rounded-full active:scale-[0.97]"
          style={{ fontSize: "clamp(0.875rem, 1vw, 1.05rem)", padding: "0.85em 2em" }}
        >
          Присоединиться
          <Heart size={14} fill="currentColor" />
        </Link>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-gray-300 hover:text-white font-medium rounded-full border border-white/10 hover:border-white/20 transition-colors duration-200 active:scale-[0.97]"
          style={{ fontSize: "clamp(0.8rem, 0.9vw, 1rem)", padding: "0.85em 1.75em" }}
        >
          Уже есть аккаунт
        </Link>
      </motion.div>

      <motion.div
        className="flex gap-10 mt-10 pt-8 border-t border-white/[0.07]"
        initial="hidden"
        animate="show"
        variants={fadeUp}
        transition={{ delay: 0.72, duration: 0.55, ease: "easeOut" }}
      >
        {STATS.map(([num, label]) => (
          <div key={label}>
            <p style={{ fontSize: "clamp(1.25rem, 2vw, 2rem)" }} className="font-bold text-white">{num}</p>
            <p className="text-[11px] text-gray-500 mt-1 uppercase tracking-wider">{label}</p>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
