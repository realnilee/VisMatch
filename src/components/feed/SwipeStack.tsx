"use client";

import { useState, useCallback, useEffect } from "react";
import { AnimatePresence } from "motion/react";
import { SwipeCard, FeedCard } from "./SwipeCard";
import { likeUser, skipUser } from "@/server/actions/likes";
import { Heart, Sparkles } from "lucide-react";

type MatchToast = { matchId: string; displayName: string; avatarUrl: string | null } | null;

type Props = {
  initialCards: FeedCard[];
  filters: Record<string, string>;
};

export function SwipeStack({ initialCards, filters }: Props) {
  const [cards, setCards] = useState<FeedCard[]>(initialCards);
  const [matchToast, setMatchToast] = useState<MatchToast>(null);
  const [loading, setLoading] = useState(false);

  // Reload cards when filters change
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams(filters);
    fetch(`/api/feed?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setCards(data.cards ?? []);
      })
      .finally(() => setLoading(false));
  }, [filters]);

  const removeTop = useCallback(() => {
    setCards((prev) => prev.slice(1));
  }, []);

  const handleLike = useCallback(async () => {
    const top = cards[0];
    if (!top) return;
    removeTop();
    const result = await likeUser(top.userId);
    if (result.type === "matched") {
      setMatchToast({ matchId: result.matchId, ...result.matchedUser });
      setTimeout(() => setMatchToast(null), 4000);
    }
  }, [cards, removeTop]);

  const handleSkip = useCallback(async () => {
    const top = cards[0];
    if (!top) return;
    removeTop();
    await skipUser(top.userId);
  }, [cards, removeTop]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[520px] gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-fuchsia-500 border-t-transparent animate-spin" />
        <p className="text-gray-500 text-sm">Ищем анкеты…</p>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[520px] gap-4 text-center px-6">
        <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.3)" }}>
          <Sparkles size={32} className="text-fuchsia-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold text-lg">Анкеты закончились</h3>
          <p className="text-gray-500 text-sm mt-1">Попробуй изменить фильтры или загляни позже</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Card stack */}
      <div className="relative w-full h-[520px]">
        <AnimatePresence>
          {cards.slice(0, 3).map((card, i) => (
            <SwipeCard
              key={card.userId}
              card={card}
              isTop={i === 0}
              index={i}
              onLike={handleLike}
              onSkip={handleSkip}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Match toast */}
      <AnimatePresence>
        {matchToast && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
          >
            <div
              className="vm-card rounded-3xl p-8 flex flex-col items-center gap-4 max-w-xs mx-4 text-center pointer-events-auto"
              style={{ border: "1px solid rgba(217,70,239,0.5)", boxShadow: "0 0 60px rgba(217,70,239,0.3)" }}
            >
              <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, #D946EF, #8B5CF6)" }}>
                <Heart size={32} className="text-white" fill="white" />
              </div>
              <div>
                <p className="text-fuchsia-400 text-sm font-semibold uppercase tracking-wider mb-1">Взаимный лайк!</p>
                <h3 className="text-white text-xl font-bold">Это матч с {matchToast.displayName} ✦</h3>
                <p className="text-gray-400 text-sm mt-1">Можно написать друг другу</p>
              </div>
              <a
                href={`/matches`}
                className="vm-gradient-btn text-white text-sm font-semibold px-6 py-2.5 rounded-full"
              >
                Написать
              </a>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
