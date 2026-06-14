"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SwipeCard, FeedCard } from "./SwipeCard";
import { likeUser, skipUser } from "@/server/actions/likes";
import { GuestModal } from "@/components/shared/GuestModal";
import { Heart, Sparkles, RefreshCw } from "lucide-react";
import Link from "next/link";

type MatchToast = { matchId: string; displayName: string; avatarUrl: string | null } | null;

type Props = {
  initialCards: FeedCard[];
  filters: Record<string, string>;
  isGuest?: boolean;
};

export function SwipeStack({ initialCards, filters, isGuest = false }: Props) {
  const [cards, setCards] = useState<FeedCard[]>(initialCards);
  const [matchToast, setMatchToast] = useState<MatchToast>(null);
  const [loading, setLoading] = useState(false);
  const [guestModal, setGuestModal] = useState<{ open: boolean; reason?: string }>({ open: false });

  const isFirstRender = useRef(true);

  useEffect(() => {
    // Skip the first render if filters are empty — initialCards already covers it
    if (isFirstRender.current && Object.keys(filters).length === 0) {
      isFirstRender.current = false;
      return;
    }
    isFirstRender.current = false;

    setLoading(true);
    const params = new URLSearchParams(filters);
    fetch(`/api/feed?${params}`)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json();
      })
      .then((data) => setCards(data.cards ?? []))
      .catch(() => setCards([]))
      .finally(() => setLoading(false));
  }, [filters]);

  const removeTop = useCallback(() => setCards((prev) => prev.slice(1)), []);

  const handleLike = useCallback(async () => {
    if (isGuest) { setGuestModal({ open: true, reason: "Зарегистрируйтесь, чтобы ставить лайки" }); return; }
    const top = cards[0];
    if (!top) return;
    removeTop();
    const result = await likeUser(top.userId);
    if (result.type === "matched") {
      setMatchToast({ matchId: result.matchId, ...result.matchedUser });
      setTimeout(() => setMatchToast(null), 5000);
    }
  }, [cards, removeTop, isGuest]);

  const handleSkip = useCallback(async () => {
    if (isGuest) { removeTop(); return; }
    const top = cards[0];
    if (!top) return;
    removeTop();
    await skipUser(top.userId);
  }, [cards, removeTop, isGuest]);

  const handleSuperLike = useCallback(async () => {
    if (isGuest) { setGuestModal({ open: true, reason: "Зарегистрируйтесь, чтобы ставить суперлайки" }); return; }
    const top = cards[0];
    if (!top) return;
    removeTop();
    const result = await likeUser(top.userId);
    if (result.type === "matched") {
      setMatchToast({ matchId: result.matchId, ...result.matchedUser });
      setTimeout(() => setMatchToast(null), 5000);
    }
  }, [cards, removeTop, isGuest]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full sm:h-[540px] gap-4">
        <div className="relative w-12 h-12">
          <div className="absolute inset-0 rounded-full border-2 border-fuchsia-500/20" />
          <div className="absolute inset-0 rounded-full border-2 border-fuchsia-500 border-t-transparent animate-spin" />
        </div>
        <p className="text-gray-500 text-sm">Подбираем анкеты…</p>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full sm:h-[540px] gap-5 text-center px-6">
        <div className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.15), rgba(139,92,246,0.15))", border: "1px solid rgba(217,70,239,0.3)" }}>
          <Sparkles size={32} className="text-fuchsia-400" />
        </div>
        <div>
          <h3 className="text-white font-bold text-xl">Анкеты закончились</h3>
          <p className="text-gray-500 text-sm mt-2 leading-relaxed">Попробуй изменить фильтры<br />или загляни позже</p>
        </div>
        <button
          onClick={() => {
            setLoading(true);
            fetch("/api/feed")
              .then((r) => {
                if (!r.ok) throw new Error(`${r.status}`);
                return r.json();
              })
              .then((d) => setCards(d.cards ?? []))
              .catch(() => setCards([]))
              .finally(() => setLoading(false));
          }}
          className="vm-btn-ghost flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium"
        >
          <RefreshCw size={14} />
          Обновить
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full sm:h-auto flex flex-col sm:block">
      <GuestModal open={guestModal.open} onClose={() => setGuestModal({ open: false })} reason={guestModal.reason} />
      <div className="relative w-full h-full sm:h-[540px]">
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
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Remaining count */}
      {cards.length > 1 && (
        <p className="text-center text-xs text-gray-600 mt-3">
          Ещё {cards.length - 1} {cards.length - 1 === 1 ? "анкета" : cards.length - 1 < 5 ? "анкеты" : "анкет"}
        </p>
      )}

      {/* Match toast */}
      <AnimatePresence>
        {matchToast && (
          <motion.div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)" }}
            onClick={() => setMatchToast(null)}
          >
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", damping: 18, stiffness: 260 }}
              className="w-full max-w-xs rounded-3xl p-8 flex flex-col items-center gap-5 text-center"
              style={{
                background: "linear-gradient(180deg, rgba(217,70,239,0.12) 0%, rgba(13,13,26,0.98) 100%)",
                border: "1px solid rgba(217,70,239,0.5)",
                boxShadow: "0 0 80px rgba(217,70,239,0.25)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Animated heart */}
              <motion.div
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
                className="w-20 h-20 rounded-full flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, #D946EF, #8B5CF6)" }}>
                <Heart size={36} className="text-white" fill="white" />
              </motion.div>

              <div>
                <p className="text-fuchsia-400 text-xs font-bold uppercase tracking-[0.15em] mb-2">Взаимный лайк!</p>
                <h3 className="text-white text-2xl font-bold leading-tight">
                  Это мэтч<br />
                  <span className="vm-gradient-text">с {matchToast.displayName}</span> ✦
                </h3>
                <p className="text-gray-400 text-sm mt-2">Самое время написать первым</p>
              </div>

              <Link
                href="/matches"
                className="w-full py-3.5 rounded-2xl text-center text-white font-bold text-sm"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
              >
                Написать сейчас
              </Link>
              <button onClick={() => setMatchToast(null)} className="text-gray-600 text-xs hover:text-gray-400 transition-colors">
                Продолжить свайпать
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
