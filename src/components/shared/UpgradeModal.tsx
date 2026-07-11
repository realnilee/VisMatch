"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, Crown, Flame, Check, Eye, Star, Video, Gauge, Infinity, Clock, Zap } from "lucide-react";
import type { Feature, Plan } from "@/lib/plans";
import { FEATURE_LABELS, PLAN_FEATURES, PLAN_PRICES } from "@/lib/plans";

type Props = {
  open: boolean;
  onClose: () => void;
  feature: Feature;
  currentPlan?: Plan;
};

const PLAN_STYLE: Record<"PLUS" | "VIP", {
  icon: React.ElementType; bg: string; border: string; color: string; label: string; price: string;
}> = {
  PLUS: { icon: Crown, bg: "linear-gradient(135deg,rgba(217,70,239,0.15),rgba(139,92,246,0.12))", border: "rgba(217,70,239,0.4)", color: "#e879f9", label: "Plus", price: "300₽/мес" },
  VIP:  { icon: Flame, bg: "linear-gradient(135deg,rgba(245,158,11,0.15),rgba(239,68,68,0.12))",  border: "rgba(245,158,11,0.4)",  color: "#fbbf24", label: "VIP",  price: "500₽/мес" },
};

const PERK_ICONS: Record<string, React.ElementType> = {
  SUPERLIKE: Star,
  WHO_VIEWED_ME: Eye,
  VIDEO_PROFILE: Video,
  FEED_PRIORITY: Gauge,
  UNLIMITED_LIKES: Infinity,
  ROULETTE_EXTENDED: Clock,
  BOOST: Zap,
  VIP_BADGE: Flame,
};

const PERK_LABELS: Record<string, string> = {
  SUPERLIKE: "Суперлайки",
  WHO_VIEWED_ME: "Кто смотрел",
  VIDEO_PROFILE: "Видео-визитка",
  FEED_PRIORITY: "Приоритет",
  UNLIMITED_LIKES: "Безлимит",
  ROULETTE_EXTENDED: "Рулетка 30 мин",
  BOOST: "Буст профиля",
  READ_RECEIPTS: "Прочитано",
  HIDE_PROFILE: "Анон. просмотр",
  PREMIUM_FILTERS: "Фильтры",
  VIP_BADGE: "VIP значок",
};

export function UpgradeModal({ open, onClose, feature, currentPlan = "FREE" }: Props) {
  const meta = FEATURE_LABELS[feature];
  const plans = (["PLUS", "VIP"] as const);

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  if (!mounted) return null;

  // Show features for the 3-perk strip (diverse selection)
  const showcaseFeatures = ["WHO_VIEWED_ME", "SUPERLIKE", "BOOST", "FEED_PRIORITY", "ROULETTE_EXTENDED", "VIDEO_PROFILE"];

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0"
            style={{ zIndex: 9997, background: "rgba(0,0,0,0.76)", backdropFilter: "blur(12px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            className="fixed inset-0 flex items-center justify-center p-4"
            style={{ zIndex: 9998 }}
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              transition={{ type: "spring", damping: 24, stiffness: 300 }}
              className="w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-3xl p-6 pb-6 relative"
              style={{
                background: "rgba(13,13,26,0.98)",
                border: "1px solid rgba(217,70,239,0.25)",
                boxShadow: "0 0 80px rgba(217,70,239,0.2), 0 24px 60px rgba(0,0,0,0.8)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close */}
              <button
                onClick={onClose}
                className="absolute right-4 top-4 p-1.5 rounded-full text-gray-600 hover:text-white transition-colors"
                style={{ background: "rgba(255,255,255,0.06)" }}
              >
                <X size={14} />
              </button>

              {/* Header */}
              <div className="flex flex-col items-center text-center mb-4">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3"
                  style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                >
                  <Crown size={26} className="text-white" />
                </div>
                <h2 className="text-lg font-bold text-white">{meta.title}</h2>
                <p className="text-sm text-gray-400 mt-1 leading-relaxed max-w-[270px]">
                  {meta.description}
                </p>
              </div>

              {/* Perks strip */}
              <div
                className="rounded-2xl p-3 mb-4 grid grid-cols-3 gap-2"
                style={{ background: "rgba(217,70,239,0.06)", border: "1px solid rgba(217,70,239,0.15)" }}
              >
                {showcaseFeatures.map((f) => {
                  const Icon = PERK_ICONS[f] ?? Star;
                  return (
                    <div key={f} className="flex flex-col items-center gap-1 text-center">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                        style={{ background: "rgba(217,70,239,0.15)" }}>
                        <Icon size={14} className="text-fuchsia-400" />
                      </div>
                      <span className="text-[10px] text-gray-400 leading-tight">{PERK_LABELS[f] ?? f}</span>
                    </div>
                  );
                })}
              </div>

              {/* Plan cards */}
              <div className="flex flex-col gap-2.5">
                {plans.map((plan) => {
                  const s = PLAN_STYLE[plan];
                  const Icon = s.icon;
                  const features = PLAN_FEATURES[plan];
                  const isPopular = plan === "PLUS";

                  return (
                    <div
                      key={plan}
                      className="rounded-2xl p-4 relative"
                      style={{ background: s.bg, border: `1px solid ${s.border}` }}
                    >
                      {isPopular && (
                        <span
                          className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-bold text-white whitespace-nowrap"
                          style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                        >
                          ПОПУЛЯРНЫЙ
                        </span>
                      )}

                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2">
                          <Icon size={14} style={{ color: s.color }} />
                          <span className="text-sm font-bold" style={{ color: s.color }}>{s.label}</span>
                        </div>
                        <span className="text-white font-bold text-base">{s.price}</span>
                      </div>

                      <ul className="space-y-1 mb-3">
                        {features.slice(0, 4).map((f) => (
                          <li key={f} className="flex items-center gap-1.5 text-xs text-gray-300">
                            <Check size={10} className="shrink-0" style={{ color: s.color }} />
                            {FEATURE_LABELS[f]?.title ?? f}
                          </li>
                        ))}
                        {features.length > 4 && (
                          <li className="text-xs text-gray-500">+{features.length - 4} функций</li>
                        )}
                      </ul>

                      <button
                        disabled
                        className="w-full py-2 rounded-xl text-xs font-semibold cursor-not-allowed"
                        style={{
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid rgba(255,255,255,0.07)",
                          color: "rgba(255,255,255,0.25)",
                        }}
                      >
                        Скоро доступно
                      </button>
                    </div>
                  );
                })}
              </div>

              <p className="text-center text-[10px] text-gray-700 mt-4">
                Оплата будет доступна в ближайшее время
              </p>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
