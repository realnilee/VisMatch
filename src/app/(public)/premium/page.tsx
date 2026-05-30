import Link from "next/link";
import { Check, Zap, Crown, Flame } from "lucide-react";

const PLANS = [
  {
    id: "lite",
    name: "Lite",
    price: "199",
    period: "мес",
    icon: Zap,
    color: "rgba(139,92,246,0.8)",
    glow: "rgba(139,92,246,0.15)",
    border: "rgba(139,92,246,0.3)",
    popular: false,
    features: [
      "20 лайков в день",
      "Базовые фильтры поиска",
      "До 4 фото в профиле",
      "Просмотр взаимных лайков",
      "Чат с мэтчами",
    ],
    disabled: ["Рулетка видеознакомств", "Суперлайки", "Кто смотрел профиль", "Приоритет в ленте"],
  },
  {
    id: "plus",
    name: "Plus",
    price: "499",
    period: "мес",
    icon: Crown,
    color: "linear-gradient(135deg,#D946EF,#8B5CF6)",
    glow: "rgba(217,70,239,0.2)",
    border: "rgba(217,70,239,0.5)",
    popular: true,
    features: [
      "Безлимитные лайки",
      "Все фильтры поиска",
      "До 12 фото в профиле",
      "Суперлайки · 5 в день",
      "Рулетка · 30 мин/день",
      "Кто смотрел твой профиль",
      "Приоритет в ленте рекомендаций",
    ],
    disabled: [],
  },
  {
    id: "vip",
    name: "VIP",
    price: "999",
    period: "мес",
    icon: Flame,
    color: "linear-gradient(135deg,#f59e0b,#ef4444)",
    glow: "rgba(245,158,11,0.15)",
    border: "rgba(245,158,11,0.4)",
    popular: false,
    features: [
      "Всё из Plus",
      "Верификация профиля ✓",
      "Рулетка без ограничений",
      "Суперлайки · 20 в день",
      "Скрытый режим просмотра",
      "Приоритет #1 в ленте",
      "VIP-значок в профиле",
    ],
    disabled: [],
  },
];

export default function PremiumPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#0A0A14" }}>

      {/* Hero */}
      <section className="relative pt-32 pb-16 px-5 text-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div style={{
            position: "absolute", top: "0", left: "50%", transform: "translateX(-50%)",
            width: "700px", height: "400px",
            background: "radial-gradient(ellipse, rgba(217,70,239,0.18) 0%, rgba(139,92,246,0.1) 45%, transparent 70%)",
            filter: "blur(60px)",
          }} />
        </div>
        <div className="relative z-10 max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-6"
            style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}>
            <Crown size={12} /> Премиум доступ
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 leading-tight">
            Больше знакомств.<br />
            <span className="vm-gradient-text">Без ограничений.</span>
          </h1>
          <p className="text-gray-400 text-lg">
            Выбери свой тариф и открой полный доступ к VisMatch
          </p>
        </div>
      </section>

      {/* Plans */}
      <section className="px-5 pb-24 max-w-5xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const Icon = plan.icon;
            return (
              <div
                key={plan.id}
                className="relative rounded-3xl p-6 flex flex-col"
                style={{
                  background: plan.popular
                    ? "linear-gradient(180deg, rgba(217,70,239,0.08) 0%, rgba(13,13,26,0.95) 100%)"
                    : "rgba(13,13,26,0.95)",
                  border: `1px solid ${plan.border}`,
                  boxShadow: plan.popular ? `0 0 40px ${plan.glow}` : `0 0 20px ${plan.glow}`,
                }}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="px-4 py-1 rounded-full text-xs font-bold text-white"
                      style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
                      Популярный
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: plan.color.startsWith("linear") ? plan.color : plan.color }}>
                    <Icon size={20} className="text-white" />
                  </div>
                  <span className="text-xl font-bold text-white">{plan.name}</span>
                </div>

                <div className="mb-6">
                  <span className="text-4xl font-bold text-white">{plan.price}₽</span>
                  <span className="text-gray-500 text-sm ml-1">/ {plan.period}</span>
                </div>

                <div className="flex-1 space-y-2.5 mb-7">
                  {plan.features.map((f) => (
                    <div key={f} className="flex items-start gap-2.5 text-sm text-gray-300">
                      <Check size={14} className="text-fuchsia-400 mt-0.5 shrink-0" />
                      {f}
                    </div>
                  ))}
                  {plan.disabled.map((f) => (
                    <div key={f} className="flex items-start gap-2.5 text-sm text-gray-600 line-through">
                      <Check size={14} className="mt-0.5 shrink-0 opacity-30" />
                      {f}
                    </div>
                  ))}
                </div>

                <Link
                  href="/register"
                  className="w-full py-3 rounded-xl text-center text-sm font-semibold text-white transition-all"
                  style={plan.popular
                    ? { background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }
                    : { background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.12)" }
                  }
                >
                  Выбрать {plan.name}
                </Link>
              </div>
            );
          })}
        </div>

        <p className="text-center text-gray-600 text-xs mt-10">
          Оплата производится ежемесячно. Отменить подписку можно в любой момент.
        </p>
      </section>
    </div>
  );
}
