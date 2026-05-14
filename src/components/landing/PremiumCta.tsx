"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { Crown, Zap, Infinity, Star, TrendingUp } from "lucide-react";

const PERKS = [
  { icon: Infinity, text: "Безлимитная рулетка" },
  { icon: Zap, text: "Суперлайки" },
  { icon: TrendingUp, text: "Поднятие в топ" },
  { icon: Star, text: "Расширенные фильтры" },
];

export function PremiumCta() {
  return (
    <section
      className="py-24 px-5 sm:px-8 relative overflow-hidden"
      style={{ backgroundColor: "#0A0A14" }}
    >
      {/* Glow behind card */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 50% 55%, rgba(217,70,239,0.13) 0%, transparent 60%)",
        }}
      />

      <div className="max-w-3xl mx-auto relative z-10">
        <motion.div
          className="vm-card rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden"
          initial={{ opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
        >
          {/* Inner glow */}
          <div
            className="absolute inset-0 pointer-events-none rounded-3xl"
            style={{
              background:
                "radial-gradient(ellipse 60% 40% at 50% 0%, rgba(217,70,239,0.12) 0%, transparent 55%)",
            }}
          />
          {/* Top gradient border */}
          <div
            className="absolute top-0 left-12 right-12 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent, rgba(217,70,239,0.6), rgba(139,92,246,0.6), transparent)",
            }}
          />

          <Crown size={36} className="text-fuchsia-400 mx-auto mb-5 relative z-10" />

          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-3 relative z-10">
            Открой{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #D946EF, #8B5CF6)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Премиум
            </span>
          </h2>

          <p className="text-gray-400 mb-8 max-w-md mx-auto text-[15px] leading-relaxed relative z-10">
            Безлимитная рулетка, суперлайки, поднятие анкеты в топ и доступ к расширенным параметрам
            внешности.
          </p>

          {/* Perks grid */}
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-3 mb-9 relative z-10">
            {PERKS.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-1.5 text-sm text-gray-300">
                <Icon size={14} className="text-fuchsia-400 shrink-0" />
                {text}
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="flex flex-wrap justify-center gap-3 relative z-10">
            <Link
              href="/premium"
              className="vm-gradient-btn inline-flex items-center gap-2 text-white font-semibold px-8 py-3.5 rounded-full text-[15px]"
            >
              <Crown size={15} />
              от 299 ₽/неделю
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center text-gray-300 hover:text-white px-6 py-3.5 rounded-full border border-white/10 hover:border-white/25 transition-colors text-sm"
            >
              Начать бесплатно
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
