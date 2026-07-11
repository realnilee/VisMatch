"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Coins, Zap, Star, CheckCircle, ArrowRight, Crown, Flame } from "lucide-react";
import Link from "next/link";
import { COIN_PACKAGES, formatCoins, type CoinPackage } from "@/lib/coin-packages";
import { PLAN_PRICES } from "@/lib/plans";
import { Analytics } from "@/lib/analytics";

// Trigger analytics on mount
function useShopOpen() {
  const [done] = useState(() => { Analytics.shopOpen(); return true; });
  return done;
}

function CoinCard({ pkg, onBuy, loading }: { pkg: CoinPackage; onBuy: () => void; loading: boolean }) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      className="relative rounded-2xl p-4 cursor-pointer flex flex-col gap-3"
      style={{
        background: pkg.popular
          ? "linear-gradient(135deg,rgba(217,70,239,0.12),rgba(139,92,246,0.08))"
          : pkg.bestValue
          ? "linear-gradient(135deg,rgba(245,158,11,0.1),rgba(239,68,68,0.06))"
          : "#0D0D1A",
        border: pkg.popular
          ? "1px solid rgba(217,70,239,0.4)"
          : pkg.bestValue
          ? "1px solid rgba(245,158,11,0.35)"
          : "1px solid rgba(255,255,255,0.07)",
      }}
      onClick={onBuy}
    >
      {/* Badge */}
      {(pkg.popular || pkg.bestValue) && (
        <span
          className="absolute -top-2.5 left-4 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white"
          style={{
            background: pkg.popular
              ? "linear-gradient(135deg,#D946EF,#8B5CF6)"
              : "linear-gradient(135deg,#f59e0b,#ef4444)",
          }}
        >
          {pkg.popular ? "ПОПУЛЯРНЫЙ" : "ВЫГОДНЕЕ ВСЕГО"}
        </span>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{
              background: pkg.popular
                ? "rgba(217,70,239,0.18)"
                : pkg.bestValue
                ? "rgba(245,158,11,0.18)"
                : "rgba(255,255,255,0.06)",
            }}>
            <Coins size={18} className={pkg.popular ? "text-fuchsia-400" : pkg.bestValue ? "text-yellow-400" : "text-gray-400"} />
          </div>
          <div>
            <p className="text-white font-bold text-base">{formatCoins(pkg.coins)} монет</p>
            {pkg.savingsPct > 0 && (
              <p className="text-xs text-green-400">Экономия {pkg.savings}₽ ({pkg.savingsPct}%)</p>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className="text-white font-bold text-lg">{pkg.price}₽</p>
          <p className="text-xs text-gray-600">{pkg.pricePerCoin.toFixed(2)}₽/монета</p>
        </div>
      </div>

      <button
        disabled={loading}
        className="w-full py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-1.5 transition-opacity disabled:opacity-60"
        style={{
          background: pkg.popular
            ? "linear-gradient(135deg,#D946EF,#8B5CF6)"
            : pkg.bestValue
            ? "linear-gradient(135deg,#f59e0b,#ef4444)"
            : "rgba(255,255,255,0.08)",
        }}
        onClick={(e) => { e.stopPropagation(); onBuy(); }}
      >
        {loading ? (
          <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
        ) : (
          <>Купить <ArrowRight size={13} /></>
        )}
      </button>
    </motion.div>
  );
}

export default function ShopPage() {
  useShopOpen();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [loadingSub, setLoadingSub] = useState<string | null>(null);

  async function buyCoin(pkg: CoinPackage) {
    if (loadingId) return;
    setLoadingId(pkg.id);
    Analytics.paymentStarted("COINS", pkg.price);
    try {
      const res = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "coins", packageId: pkg.id }),
      });
      const data = await res.json() as { confirmationUrl?: string; error?: string };
      if (data.confirmationUrl) {
        window.location.href = data.confirmationUrl;
      } else {
        alert(data.error ?? "Ошибка платёжной системы");
        setLoadingId(null);
      }
    } catch {
      alert("Ошибка сети");
      setLoadingId(null);
    }
  }

  async function buySub(plan: "PLUS" | "VIP") {
    if (loadingSub) return;
    setLoadingSub(plan);
    const price = PLAN_PRICES[plan].monthly;
    Analytics.paymentStarted("SUBSCRIPTION", price);
    try {
      const res = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "subscription", plan }),
      });
      const data = await res.json() as { confirmationUrl?: string; error?: string };
      if (data.confirmationUrl) {
        window.location.href = data.confirmationUrl;
      } else {
        alert(data.error ?? "Ошибка платёжной системы");
        setLoadingSub(null);
      }
    } catch {
      alert("Ошибка сети");
      setLoadingSub(null);
    }
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
      <div className="max-w-2xl mx-auto px-4 py-5 pb-24 sm:pb-8 space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Магазин</h1>
          <p className="text-sm text-gray-500">Монеты, подписки, возможности</p>
        </div>

        {/* Subscriptions */}
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Подписки</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* PLUS */}
            <motion.div whileHover={{ scale: 1.02 }} className="relative rounded-2xl p-5 flex flex-col gap-3"
              style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.1),rgba(139,92,246,0.07))", border: "1px solid rgba(217,70,239,0.35)" }}>
              <span className="absolute -top-2.5 left-4 px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>ПОПУЛЯРНЫЙ</span>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
                  <Crown size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-white font-bold">Plus</p>
                  <p className="text-xs text-gray-500">Суперлайки, Boost, фильтры</p>
                </div>
                <span className="ml-auto text-white font-bold text-xl">300₽<span className="text-xs text-gray-500 font-normal">/мес</span></span>
              </div>
              <button onClick={() => buySub("PLUS")} disabled={loadingSub !== null}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-1.5 disabled:opacity-60"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
                {loadingSub === "PLUS" ? <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> : <>Оформить Plus <ArrowRight size={13} /></>}
              </button>
            </motion.div>

            {/* VIP */}
            <motion.div whileHover={{ scale: 1.02 }} className="relative rounded-2xl p-5 flex flex-col gap-3"
              style={{ background: "linear-gradient(135deg,rgba(245,158,11,0.1),rgba(239,68,68,0.06))", border: "1px solid rgba(245,158,11,0.35)" }}>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg,#f59e0b,#ef4444)" }}>
                  <Flame size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-white font-bold">VIP</p>
                  <p className="text-xs text-gray-500">Безлимит + видео + скрытость</p>
                </div>
                <span className="ml-auto text-white font-bold text-xl">500₽<span className="text-xs text-gray-500 font-normal">/мес</span></span>
              </div>
              <button onClick={() => buySub("VIP")} disabled={loadingSub !== null}
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-1.5 disabled:opacity-60"
                style={{ background: "linear-gradient(135deg,#f59e0b,#ef4444)" }}>
                {loadingSub === "VIP" ? <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> : <>Оформить VIP <ArrowRight size={13} /></>}
              </button>
            </motion.div>
          </div>
        </div>

        {/* Coins */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Coins size={13} className="text-fuchsia-400" />
            <p className="text-xs text-gray-500 uppercase tracking-wider">Монеты</p>
          </div>
          <div className="space-y-3">
            {COIN_PACKAGES.map((pkg) => (
              <CoinCard
                key={pkg.id}
                pkg={pkg}
                loading={loadingId === pkg.id}
                onBuy={() => buyCoin(pkg)}
              />
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div className="rounded-2xl p-4 space-y-3"
          style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}>
          <p className="text-xs text-gray-600 uppercase tracking-wider">Часто спрашивают</p>
          {[
            ["Куда идут монеты?", "На подарки, суперлайки и другие бонусы внутри VisMatch."],
            ["Как работает подписка?", "30 дней с момента оплаты. Автопродление не подключено — нужно продлять вручную."],
            ["Возврат средств?", "В течение 24ч с момента оплаты при неиспользованном остатке — напиши в поддержку."],
          ].map(([q, a]) => (
            <div key={q}>
              <p className="text-sm text-white font-medium mb-0.5">{q}</p>
              <p className="text-xs text-gray-500">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
