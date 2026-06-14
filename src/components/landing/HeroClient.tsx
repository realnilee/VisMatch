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
    <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
      {FEATURE_CHIPS.map(({ icon: Icon, label, sub }, i) => (
        <motion.div
          key={label}
          className="flex items-center gap-2 vm-card rounded-full px-3.5 py-2"
          initial="hidden"
          animate="show"
          variants={fadeUp}
          transition={{ delay: 0.08 + i * 0.08, duration: 0.5 }}
        >
          <Icon size={13} className="text-fuchsia-400 shrink-0" />
          <div className="leading-none">
            <p className="text-[10px] font-semibold text-white/85 tracking-widest">{label}</p>
            <p className="text-[9px] text-gray-600 hidden sm:block mt-0.5">{sub}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

export function HeroText() {
  return (
    <div className="max-w-xl">
      <motion.div className="flex items-center gap-3 mb-8" initial="hidden" animate="show" variants={fadeUp} transition={{ delay: 0.22, duration: 0.6 }}>
        <LogoIcon size={46} />
        <div>
          <p className="text-xl font-bold tracking-tight">
            <span className="text-white">Vis</span>
            <span className="vm-gradient-text">Match</span>
          </p>
          <p className="text-[10px] text-gray-500 tracking-[0.18em] uppercase mt-0.5">
            Больше чем знакомства&nbsp;&nbsp;|&nbsp;&nbsp;18+
          </p>
        </div>
      </motion.div>

      <motion.h1
        className="text-5xl sm:text-6xl lg:text-[72px] font-extrabold leading-[1.04] tracking-[-0.01em] mb-5"
        initial="hidden" animate="show" variants={fadeUp} transition={{ delay: 0.36, duration: 0.7 }}
      >
        <span style={{ background: "linear-gradient(130deg, #F472B6 0%, #D946EF 48%, #8B5CF6 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
          БОЛЬШЕ ЧЕМ
        </span>
        <br />
        <span className="text-white">ЗНАКОМСТВА</span>
      </motion.h1>

      <motion.p className="text-[15px] sm:text-base text-gray-400 mb-9 max-w-md leading-relaxed" initial="hidden" animate="show" variants={fadeUp} transition={{ delay: 0.5, duration: 0.6 }}>
        VisMatch — место, где желания встречаются.<br />
        Знакомься, общайся, наслаждайся.
      </motion.p>

      <motion.div className="flex flex-wrap gap-3" initial="hidden" animate="show" variants={fadeUp} transition={{ delay: 0.64, duration: 0.6 }}>
        <Link href="/register" className="vm-gradient-btn inline-flex items-center gap-2 text-white font-semibold px-8 py-3.5 rounded-full text-[15px]">
          Присоединиться
          <Heart size={15} fill="currentColor" />
        </Link>
        <Link href="/login" className="inline-flex items-center gap-2 text-gray-300 hover:text-white font-medium px-6 py-3.5 rounded-full border border-white/10 hover:border-white/25 transition-colors text-[14px]">
          Уже есть аккаунт
        </Link>
      </motion.div>

      <motion.div className="flex gap-8 mt-10 pt-8 border-t border-white/[0.06]" initial="hidden" animate="show" variants={fadeUp} transition={{ delay: 0.8, duration: 0.6 }}>
        {STATS.map(([num, label]) => (
          <div key={label}>
            <p className="text-[22px] font-bold" style={{ background: "linear-gradient(135deg, #D946EF, #8B5CF6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              {num}
            </p>
            <p className="text-[11px] text-gray-600 mt-0.5">{label}</p>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
