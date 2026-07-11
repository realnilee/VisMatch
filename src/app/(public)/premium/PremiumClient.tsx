"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { Check, Crown, Flame, Lock, Zap, Eye, Star, Video, Gauge, BadgeCheck, ArrowRight, Sparkles } from "lucide-react";

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "0",
    icon: Zap,
    gradient: null,
    border: "rgba(255,255,255,0.08)",
    glow: null,
    popular: false,
    features: [
      "20 лайков в день",
      "До 6 фото в профиле",
      "Чат с мэтчами",
      "Базовый поиск",
    ],
    disabled: [
      "Суперлайки",
      "Кто смотрел профиль",
      "Boost профиля",
      "Приоритет в ленте",
      "Рулетка 30 мин/день",
      "Видео-визитка",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    price: "300",
    icon: Crown,
    gradient: "linear-gradient(135deg,#D946EF,#8B5CF6)",
    border: "rgba(217,70,239,0.45)",
    glow: "rgba(217,70,239,0.18)",
    popular: true,
    features: [
      "50 лайков в день",
      "2 суперлайка в день",
      "Кто смотрел профиль",
      "Boost профиля (раз в 24ч)",
      "Приоритет в ленте",
      "Расширенные фильтры",
      "Статус прочтения",
      "Рулетка 30 мин/день",
    ],
    disabled: [],
  },
  {
    id: "vip",
    name: "VIP",
    price: "500",
    icon: Flame,
    gradient: "linear-gradient(135deg,#f59e0b,#ef4444)",
    border: "rgba(245,158,11,0.4)",
    glow: "rgba(245,158,11,0.15)",
    popular: false,
    features: [
      "Безлимитные лайки",
      "10 суперлайков в день",
      "Всё из Plus",
      "Boost (раз в 8ч)",
      "Видео-визитка",
      "Скрытый просмотр",
      "VIP-значок на профиле",
      "Рулетка без ограничений",
    ],
    disabled: [],
  },
];

const SHOWCASE = [
  { icon: Eye,        label: "Кто смотрел",       plan: "Plus" },
  { icon: Star,       label: "Суперлайки",         plan: "Plus" },
  { icon: Zap,        label: "Boost профиля",      plan: "Plus" },
  { icon: Video,      label: "Видео-визитка",      plan: "VIP"  },
  { icon: Gauge,      label: "Приоритет в ленте",  plan: "Plus" },
  { icon: BadgeCheck, label: "VIP-значок",         plan: "VIP"  },
];

const WHY_ITEMS = [
  { icon: Sparkles, title: "В 3× больше мэтчей", desc: "Приоритет в ленте и Boost делают тебя заметнее" },
  { icon: Eye,      title: "Знай, кто смотрит",   desc: "Видишь всех, кто открывал твой профиль"       },
  { icon: Star,     title: "Суперлайки выделяют",  desc: "Выделяются в ленте и повышают шанс ответа"   },
];

// Comparison row data
const COMPARE_ROWS = [
  { feature: "Лайков в день",        free: "20",    plus: "50",   vip: "∞"  },
  { feature: "Суперлайков в день",   free: "—",     plus: "2",    vip: "10" },
  { feature: "Boost профиля",        free: "—",     plus: "24ч",  vip: "8ч" },
  { feature: "Кто смотрел профиль",  free: "—",     plus: "✓",    vip: "✓"  },
  { feature: "Приоритет в ленте",    free: "—",     plus: "✓",    vip: "✓"  },
  { feature: "Видео-визитка",        free: "—",     plus: "—",    vip: "✓"  },
  { feature: "Скрытый просмотр",     free: "—",     plus: "—",    vip: "✓"  },
];

const container = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const item = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, damping: 20, stiffness: 240 } },
};

export function PremiumClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>

      {/* Hero */}
      <section className="relative pt-28 pb-14 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
            width: "700px", height: "400px",
            background: "radial-gradient(ellipse, rgba(217,70,239,0.18) 0%, rgba(139,92,246,0.1) 45%, transparent 70%)",
            filter: "blur(60px)",
          }} />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", damping: 22, stiffness: 200 }}
          className="relative z-10 max-w-2xl mx-auto"
        >
          <motion.span
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1, type: "spring", damping: 18, stiffness: 280 }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-6"
            style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}
          >
            <Crown size={12} /> Премиум доступ
          </motion.span>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 leading-tight">
            Больше знакомств.<br />
            <span className="vm-gradient-text">Без ограничений.</span>
          </h1>
          <p className="text-gray-400 text-lg">Выбери тариф и открой полный доступ к VisMatch</p>
        </motion.div>
      </section>

      {/* Feature strip */}
      <section className="px-5 pb-12 max-w-3xl mx-auto">
        <motion.div
          variants={container}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-3 sm:grid-cols-6 gap-3"
        >
          {SHOWCASE.map(({ icon: Icon, label, plan }) => (
            <motion.div
              key={label}
              variants={item}
              whileHover={{ scale: 1.06, y: -2 }}
              className="flex flex-col items-center gap-2 rounded-2xl p-3 text-center cursor-default"
              style={{ background: "rgba(217,70,239,0.06)", border: "1px solid rgba(217,70,239,0.12)" }}
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                style={{ background: "rgba(217,70,239,0.15)" }}>
                <Icon size={15} className="text-fuchsia-400" />
              </div>
              <span className="text-[11px] text-gray-300 leading-tight font-medium">{label}</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold"
                style={plan === "VIP"
                  ? { background: "rgba(245,158,11,0.18)", color: "#fbbf24" }
                  : { background: "rgba(217,70,239,0.18)", color: "#e879f9" }}>
                {plan}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Why it's worth it */}
      <section className="px-5 pb-14 max-w-3xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ type: "spring", damping: 20 }}
          className="text-lg font-bold text-white mb-5"
        >
          Почему это выгодно
        </motion.h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {WHY_ITEMS.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, type: "spring", damping: 20, stiffness: 240 }}
              whileHover={{ y: -3 }}
              className="rounded-2xl p-4 flex flex-col gap-3"
              style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}
            >
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: "rgba(217,70,239,0.1)", border: "1px solid rgba(217,70,239,0.2)" }}>
                <Icon size={16} className="text-fuchsia-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white mb-1">{title}</p>
                <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Coming-soon banner */}
      {isLoggedIn && (
        <section className="px-5 pb-6 max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-start gap-3 rounded-2xl px-5 py-4"
            style={{ background: "rgba(217,70,239,0.08)", border: "1px solid rgba(217,70,239,0.25)" }}
          >
            <Lock size={15} className="text-fuchsia-400 shrink-0 mt-0.5" />
            <p className="text-sm text-gray-300 leading-relaxed">
              <span className="text-white font-semibold">Подписки в закрытом тестировании.</span>{" "}
              Оплата появится в ближайшее время — следите за обновлениями.
            </p>
          </motion.div>
        </section>
      )}

      {/* Plans */}
      <section className="px-5 pb-12 max-w-3xl mx-auto">
        <motion.div
          variants={container}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          className="grid grid-cols-1 md:grid-cols-3 gap-5"
        >
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            return (
              <motion.div
                key={plan.id}
                variants={item}
                whileHover={{ y: -5, boxShadow: plan.glow ? `0 16px 48px ${plan.glow}` : "0 8px 32px rgba(0,0,0,0.3)" }}
                className="relative rounded-3xl p-6 flex flex-col transition-shadow"
                style={{
                  background: plan.popular
                    ? "linear-gradient(180deg, rgba(217,70,239,0.07) 0%, rgba(13,13,26,0.97) 100%)"
                    : "#0D0D1A",
                  border: `1px solid ${plan.border}`,
                  boxShadow: plan.glow ? `0 0 40px ${plan.glow}` : "none",
                }}
              >
                {plan.popular && (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.3, type: "spring", damping: 16 }}
                    className="absolute -top-3 left-1/2 -translate-x-1/2"
                  >
                    <span className="px-4 py-1 rounded-full text-[11px] font-bold text-white"
                      style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
                      Популярный
                    </span>
                  </motion.div>
                )}

                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: plan.gradient ?? "rgba(255,255,255,0.06)" }}>
                    <Icon size={17} className="text-white" />
                  </div>
                  <span className="text-lg font-bold text-white">{plan.name}</span>
                </div>

                <div className="mb-5">
                  <span className="text-3xl font-bold text-white">{plan.price}₽</span>
                  <span className="text-gray-500 text-sm ml-1">/мес</span>
                </div>

                <div className="flex-1 space-y-2 mb-6">
                  {plan.features.map((f, fi) => (
                    <motion.div
                      key={f}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: fi * 0.04 }}
                      className="flex items-start gap-2 text-sm text-gray-300"
                    >
                      <Check size={13} className="mt-0.5 shrink-0 text-fuchsia-400" />
                      {f}
                    </motion.div>
                  ))}
                  {plan.disabled.map((f) => (
                    <div key={f} className="flex items-start gap-2 text-sm text-gray-700 line-through">
                      <Check size={13} className="mt-0.5 shrink-0 opacity-25" />
                      {f}
                    </div>
                  ))}
                </div>

                {isLoggedIn ? (
                  plan.id !== "free" ? (
                    <Link
                      href="/shop"
                      className="w-full py-2.5 rounded-xl text-center text-sm font-semibold text-white flex items-center justify-center gap-1.5 transition-all hover:opacity-90 active:scale-95"
                      style={plan.popular
                        ? { background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }
                        : { background: "linear-gradient(135deg,rgba(245,158,11,0.8),rgba(239,68,68,0.8))" }
                      }
                    >
                      Выбрать {plan.name} <ArrowRight size={13} />
                    </Link>
                  ) : (
                    <div
                      className="w-full py-2.5 rounded-xl text-center text-sm font-semibold cursor-default select-none"
                      style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.25)" }}
                    >
                      Текущий тариф
                    </div>
                  )
                ) : (
                  <Link
                    href="/register"
                    className="w-full py-2.5 rounded-xl text-center text-sm font-semibold text-white block transition-all hover:opacity-90 active:scale-95"
                    style={plan.popular
                      ? { background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }
                      : { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }
                    }
                  >
                    {plan.id === "free" ? "Начать бесплатно" : `Выбрать ${plan.name}`}
                  </Link>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </section>

      {/* Comparison table */}
      <section className="px-5 pb-16 max-w-3xl mx-auto">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ type: "spring", damping: 20 }}
          className="text-lg font-bold text-white mb-5"
        >
          Сравнение тарифов
        </motion.h2>
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="rounded-2xl overflow-hidden"
          style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {/* Header */}
          <div className="grid grid-cols-4 px-4 py-3 border-b" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
            <div className="text-xs text-gray-600 uppercase tracking-wider">Функция</div>
            <div className="text-xs text-center text-gray-600">Free</div>
            <div className="text-xs text-center text-fuchsia-400 font-semibold">Plus</div>
            <div className="text-xs text-center text-yellow-400 font-semibold">VIP</div>
          </div>
          {COMPARE_ROWS.map(({ feature, free, plus, vip }, i) => (
            <motion.div
              key={feature}
              initial={{ opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="grid grid-cols-4 px-4 py-3 border-b last:border-0 hover:bg-white/[0.02] transition-colors"
              style={{ borderColor: "rgba(255,255,255,0.04)" }}
            >
              <div className="text-xs text-gray-400">{feature}</div>
              <div className="text-xs text-center text-gray-600">{free}</div>
              <div className="text-xs text-center text-fuchsia-300 font-medium">{plus}</div>
              <div className="text-xs text-center text-yellow-300 font-medium">{vip}</div>
            </motion.div>
          ))}
        </motion.div>

        <p className="text-center text-gray-700 text-xs mt-8">
          Подписка обновляется ежемесячно. Отмена доступна в любой момент.
        </p>
      </section>
    </div>
  );
}
