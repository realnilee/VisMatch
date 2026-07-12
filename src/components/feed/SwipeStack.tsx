"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { SwipeCard, FeedCard } from "./SwipeCard";
import { likeUser, skipUser } from "@/server/actions/likes";
import { GuestModal } from "@/components/shared/GuestModal";
import { UpgradeModal } from "@/components/shared/UpgradeModal";
import { useMatchCelebration } from "@/contexts/MatchCelebrationContext";
import { Heart, RefreshCw, RotateCcw, Star, Shuffle, WifiOff } from "lucide-react";
import { FeedCardSkeleton } from "@/components/ui/Skeleton";
import type { Feature } from "@/lib/plans";

type Props = {
  initialCards: FeedCard[];
  filters: Record<string, string>;
  isGuest?: boolean;
  hasSkips?: boolean;
  plan?: string;
  onResetFilters?: () => void;
};

export function SwipeStack({ initialCards, filters, isGuest = false, hasSkips = false, plan = "FREE", onResetFilters }: Props) {
  const [cards, setCards] = useState<FeedCard[]>(initialCards);
  const [superToast, setSuperToast] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(false);
  const [skipsCleared, setSkipsCleared] = useState(false);
  const [viewedCount, setViewedCount] = useState(0);
  const [exitDir, setExitDir] = useState<"like" | "skip" | "super">("like");

  // Modals
  const [guestModal, setGuestModal]     = useState<{ open: boolean; reason?: string }>({ open: false });
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; feature: Feature }>({ open: false, feature: "SUPERLIKE" });

  const { show: showCelebration } = useMatchCelebration();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current && Object.keys(filters).length === 0) {
      isFirstRender.current = false;
      return;
    }
    isFirstRender.current = false;

    setLoading(true);
    setFetchError(false);
    const params = new URLSearchParams(filters);
    fetch(`/api/feed?${params}`)
      .then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); })
      .then((data) => setCards(data.cards ?? []))
      .catch(() => { setFetchError(true); setCards([]); })
      .finally(() => setLoading(false));
  }, [filters]);

  const removeTop = useCallback(() => {
    setCards((prev) => prev.slice(1));
    setViewedCount((n) => n + 1);
  }, []);

  const handleLike = useCallback(async () => {
    if (isGuest) { setGuestModal({ open: true, reason: "Зарегистрируйтесь, чтобы ставить лайки" }); return; }
    const top = cards[0];
    if (!top) return;
    flushSync(() => setExitDir("like"));
    removeTop();
    const result = await likeUser(top.userId, false);
    if (result.type === "matched") {
      showCelebration({ matchId: result.matchId, partner: result.matchedUser });
    } else if (result.type === "limit_reached") {
      setCards((prev) => [top, ...prev]);
      setViewedCount((n) => Math.max(0, n - 1));
      setUpgradeModal({ open: true, feature: "UNLIMITED_LIKES" });
    }
  }, [cards, removeTop, isGuest, showCelebration]);

  const handleSkip = useCallback(async () => {
    flushSync(() => setExitDir("skip"));
    if (isGuest) { removeTop(); return; }
    const top = cards[0];
    if (!top) return;
    removeTop();
    await skipUser(top.userId);
  }, [cards, removeTop, isGuest]);

  const handleSuperLike = useCallback(async () => {
    if (isGuest) { setGuestModal({ open: true, reason: "Зарегистрируйтесь, чтобы ставить суперлайки" }); return; }
    // Gate FREE users immediately — no server round-trip, no misleading toast
    if (plan === "FREE") {
      setUpgradeModal({ open: true, feature: "SUPERLIKE" });
      return;
    }
    const top = cards[0];
    if (!top) return;
    flushSync(() => setExitDir("super"));
    removeTop();
    setSuperToast(true);
    const result = await likeUser(top.userId, true);
    if (result.type === "matched") {
      setSuperToast(false);
      showCelebration({ matchId: result.matchId, partner: result.matchedUser, isSuperLike: true });
    } else if (result.type === "plan_required" || result.type === "limit_reached") {
      setSuperToast(false);
      setCards((prev) => [top, ...prev]);
      setViewedCount((n) => Math.max(0, n - 1));
      setUpgradeModal({ open: true, feature: "SUPERLIKE" });
    } else {
      setTimeout(() => setSuperToast(false), 2500);
    }
  }, [cards, removeTop, isGuest, showCelebration, plan]);

  const fetchFeed = useCallback((extraParams?: Record<string, string>) => {
    setLoading(true);
    setFetchError(false);
    const params = new URLSearchParams({ ...filters, ...extraParams });
    fetch(`/api/feed?${params}`)
      .then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); })
      .then((d) => { setCards(d.cards ?? []); setViewedCount(0); })
      .catch(() => { setFetchError(true); setCards([]); })
      .finally(() => setLoading(false));
  }, [filters]);

  const isPlus = plan === "PLUS" || plan === "VIP";

  if (loading) {
    return (
      <div className="relative w-full flex-1 min-h-0 sm:flex-none sm:h-[540px]">
        <FeedCardSkeleton />
      </div>
    );
  }

  const hasActiveFilters = Object.keys(filters).length > 0;

  if (fetchError) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", damping: 22, stiffness: 200 }}
        className="flex flex-col items-center justify-center h-full sm:h-[540px] gap-5 text-center px-6"
      >
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 16, stiffness: 280, delay: 0.1 }}
          className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.25)" }}
        >
          <WifiOff size={32} className="text-red-400" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
          <h3 className="text-white font-bold text-xl">Нет подключения</h3>
          <p className="text-gray-500 text-sm mt-2 leading-relaxed">
            Не удалось загрузить ленту. Проверь интернет и попробуй снова.
          </p>
        </motion.div>
        <motion.button
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26 }}
          onClick={() => fetchFeed()}
          whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
          className="vm-btn-ghost flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium"
        >
          <RefreshCw size={14} /> Попробовать снова
        </motion.button>
      </motion.div>
    );
  }

  if (cards.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", damping: 22, stiffness: 200 }}
        className="flex flex-col items-center justify-center h-full sm:h-[540px] gap-5 text-center px-6"
      >
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", damping: 16, stiffness: 280, delay: 0.1 }}
          className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.15),rgba(139,92,246,0.15))", border: "1px solid rgba(217,70,239,0.3)" }}
        >
          <Heart size={32} className="text-fuchsia-400" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
          <h3 className="text-white font-bold text-xl">
            {viewedCount > 0 ? "На сегодня анкеты закончились" : "Новых анкет пока нет"}
          </h3>
          {viewedCount > 0 && (
            <p className="text-fuchsia-400/70 text-sm font-semibold mt-1">
              Просмотрено {viewedCount} {viewedCount === 1 ? "анкета" : viewedCount < 5 ? "анкеты" : "анкет"}
            </p>
          )}
          <p className="text-gray-500 text-sm mt-2 leading-relaxed">
            {hasActiveFilters
              ? "Попробуй сбросить фильтры или обнови рекомендации"
              : "Загляни позже — скоро появятся новые люди"}
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26 }}
          className="flex flex-col gap-2 items-center w-full max-w-xs"
        >
          {hasActiveFilters && onResetFilters && (
            <motion.button
              onClick={onResetFilters}
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium"
              style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.18),rgba(139,92,246,0.18))", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}
            >
              <RotateCcw size={14} /> Сбросить фильтры
            </motion.button>
          )}
          <motion.button
            onClick={() => fetchFeed()}
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            className="vm-btn-ghost flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium"
          >
            <RefreshCw size={14} /> Обновить позже
          </motion.button>
          {isPlus && (
            <motion.button
              onClick={() => fetchFeed({ shuffle: "1" })}
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium"
              style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.2),rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.4)", color: "#f0abfc" }}
            >
              <Shuffle size={14} /> Перемешать рекомендации
            </motion.button>
          )}
          {(hasSkips || skipsCleared) && !isGuest && (
            <motion.button
              onClick={async () => {
                await fetch("/api/feed/skips", { method: "DELETE" }).catch(() => {});
                setSkipsCleared(true);
                fetchFeed();
              }}
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium"
              style={{ background: "rgba(217,70,239,0.12)", border: "1px solid rgba(217,70,239,0.25)", color: "#f0abfc" }}
            >
              <RotateCcw size={14} /> Вернуть пропущенных
            </motion.button>
          )}
        </motion.div>
      </motion.div>
    );
  }

  return (
    <div className="relative flex-1 min-h-0 sm:h-auto flex flex-col sm:block">
      <GuestModal open={guestModal.open} onClose={() => setGuestModal({ open: false })} reason={guestModal.reason} />
      <UpgradeModal open={upgradeModal.open} onClose={() => setUpgradeModal(u => ({ ...u, open: false }))} feature={upgradeModal.feature} />

      <div className="relative w-full flex-1 min-h-0 sm:flex-none sm:h-[540px]">
        <AnimatePresence>
          {cards.slice(0, 3).map((card, i) => (
            <SwipeCard
              key={card.userId}
              card={card}
              isTop={i === 0}
              index={i}
              onLike={handleLike}
              onSkip={handleSkip}
              onSuperLike={handleSuperLike}
              exitDir={i === 0 ? exitDir : "like"}
            />
          ))}
        </AnimatePresence>
      </div>

      {cards.length > 1 && (
        <p className="text-center text-xs text-gray-600 mt-3">
          Ещё {cards.length - 1}{" "}
          {cards.length - 1 === 1 ? "анкета" : cards.length - 1 < 5 ? "анкеты" : "анкет"}
        </p>
      )}

      <AnimatePresence>
        {superToast && (
          <motion.div
            className="fixed bottom-28 sm:bottom-8 left-1/2 -translate-x-1/2 z-[85] flex items-center gap-2.5 px-5 py-3 rounded-2xl shadow-2xl"
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            style={{
              background: "linear-gradient(135deg,rgba(250,204,21,0.18),rgba(245,158,11,0.14))",
              border: "1px solid rgba(250,204,21,0.45)",
              boxShadow: "0 8px 32px rgba(250,204,21,0.2)",
              backdropFilter: "blur(12px)",
            }}
          >
            <Star size={16} className="text-yellow-400 shrink-0" fill="currentColor" />
            <span className="text-yellow-300 text-sm font-semibold">Суперлайк отправлен!</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
