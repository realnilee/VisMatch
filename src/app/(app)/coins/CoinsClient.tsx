"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Coins, Zap, Clock, Star, ChevronRight, Lock, Sparkles } from "lucide-react";
import Link from "next/link";
import { useCoinBalance } from "@/hooks/useCoinBalance";

type Package = {
  coins: number;
  price: number;
  bonus?: string;
  popular?: boolean;
  highlight?: boolean;
};

const PACKAGES: Package[] = [
  { coins: 100,  price: 99 },
  { coins: 250,  price: 239,  bonus: "+10%" },
  { coins: 500,  price: 449,  bonus: "+20%", popular: true },
  { coins: 1000, price: 849,  bonus: "+30%" },
  { coins: 2500, price: 1999, bonus: "+50%" },
  { coins: 5000, price: 3699, bonus: "+80%", highlight: true },
];

const COIN_USES = [
  { emoji: "🧸", label: "Мишка",          price: 15 },
  { emoji: "💐", label: "Букет",           price: 120 },
  { emoji: "🍾", label: "Шампусик",        price: 300 },
  { emoji: "🏎",  label: "Машина мечты",   price: 2500 },
];

type Props = { initialBalance: number; isGuest: boolean };

export function CoinsClient({ initialBalance, isGuest }: Props) {
  const { balance } = useCoinBalance(initialBalance, undefined);
  const [tapped, setTapped] = useState<number | null>(null);

  const handleBuy = (idx: number) => {
    setTapped(idx);
    setTimeout(() => setTapped(null), 600);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <div className="max-w-lg mx-auto px-4 py-8 pb-24 space-y-6">

        {/* ── Hero ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-4"
            style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.25),rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.35)" }}
          >
            <span className="text-4xl">🪙</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Монеты VisMatch</h1>
          <p className="text-gray-400 text-sm">Дари подарки, выражай чувства</p>
        </motion.div>

        {/* ── Balance ── */}
        {!isGuest && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl p-4 flex items-center justify-between"
            style={{ background: "rgba(217,70,239,0.08)", border: "1px solid rgba(217,70,239,0.2)" }}
          >
            <div>
              <p className="text-xs text-gray-500 mb-0.5">Ваш баланс</p>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold text-white">{balance.toLocaleString("ru-RU")}</span>
                <span className="text-fuchsia-400 text-sm font-medium">монет</span>
              </div>
            </div>
            <Coins size={32} className="text-fuchsia-400/60" />
          </motion.div>
        )}

        {isGuest && (
          <div className="rounded-2xl p-4 flex items-center gap-3"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}>
            <Lock size={16} className="text-gray-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-300">Войдите чтобы видеть баланс и покупать монеты</p>
            </div>
            <Link href="/login" className="text-xs text-fuchsia-400 shrink-0">Войти</Link>
          </div>
        )}

        {/* ── Packages ── */}
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Пакеты монет</p>
          <div className="grid grid-cols-2 gap-2.5">
            {PACKAGES.map((pkg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 * i }}
                onClick={() => handleBuy(i)}
                className="relative rounded-2xl p-4 cursor-pointer select-none transition-all active:scale-[0.97]"
                style={pkg.popular || pkg.highlight
                  ? {
                      background: pkg.highlight
                        ? "linear-gradient(135deg,rgba(245,158,11,0.12),rgba(217,70,239,0.1))"
                        : "linear-gradient(135deg,rgba(217,70,239,0.12),rgba(139,92,246,0.1))",
                      border: `1px solid ${pkg.highlight ? "rgba(245,158,11,0.35)" : "rgba(217,70,239,0.35)"}`,
                    }
                  : { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }
                }
              >
                {pkg.popular && (
                  <span
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[9px] font-bold text-white whitespace-nowrap"
                    style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                  >
                    ПОПУЛЯРНЫЙ
                  </span>
                )}
                {pkg.highlight && (
                  <span
                    className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[9px] font-bold text-white whitespace-nowrap"
                    style={{ background: "linear-gradient(135deg,#f59e0b,#ef4444)" }}
                  >
                    МАКСИМУМ
                  </span>
                )}

                <div className="text-2xl font-bold text-white mb-0.5">
                  {pkg.coins.toLocaleString("ru-RU")}
                </div>
                <div className="flex items-center gap-1.5 mb-3">
                  <span className="text-xs text-gray-500">монет</span>
                  {pkg.bonus && (
                    <span
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                      style={{ background: "rgba(74,222,128,0.15)", color: "#4ade80" }}
                    >
                      {pkg.bonus}
                    </span>
                  )}
                </div>
                <button
                  className="w-full py-2 rounded-xl text-xs font-semibold cursor-not-allowed"
                  style={{
                    background: tapped === i
                      ? "rgba(217,70,239,0.12)"
                      : "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    color: "rgba(255,255,255,0.35)",
                  }}
                >
                  {pkg.price.toLocaleString("ru-RU")} ₽ · Скоро
                </button>
              </motion.div>
            ))}
          </div>
          <p className="text-center text-[11px] text-gray-700 mt-3">
            Оплата будет доступна после подключения платёжной системы
          </p>
        </div>

        {/* ── What are coins for ── */}
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">На что тратить монеты</p>
          <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid rgba(255,255,255,0.06)" }}>
            {COIN_USES.map((u, i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-4 py-3 border-b last:border-0"
                style={{ borderColor: "rgba(255,255,255,0.05)" }}
              >
                <span className="text-2xl">{u.emoji}</span>
                <span className="flex-1 text-sm text-gray-300">{u.label}</span>
                <span className="text-xs font-semibold text-fuchsia-400">{u.price} 🪙</span>
              </div>
            ))}
            <div
              className="flex items-center gap-3 px-4 py-3"
              style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
            >
              <Sparkles size={18} className="text-fuchsia-400" />
              <span className="flex-1 text-sm text-gray-300">+ ещё 6 подарков</span>
              <Link href="/feed" className="text-xs text-fuchsia-400 flex items-center gap-0.5">
                Смотреть <ChevronRight size={11} />
              </Link>
            </div>
          </div>
        </div>

        {/* ── FAQ ── */}
        <div className="space-y-2">
          {[
            { q: "Когда появится оплата?", a: "Мы подключаем платёжную систему — скоро будет доступно. Следите за обновлениями." },
            { q: "Монеты сгорают?", a: "Нет — ваши монеты хранятся бессрочно на аккаунте." },
            { q: "Можно ли вернуть монеты?", a: "Потраченные на подарки монеты не возвращаются. Покупка монет — финальная." },
          ].map(({ q, a }, i) => (
            <div key={i} className="rounded-xl p-3.5"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <p className="text-sm text-white font-medium mb-1">{q}</p>
              <p className="text-xs text-gray-500 leading-relaxed">{a}</p>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
