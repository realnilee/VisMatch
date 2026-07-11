"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { MatchCelebrationModal } from "@/components/shared/MatchCelebrationModal";

export type MatchCelebrationData = {
  matchId: string;
  partner: { displayName: string; avatarUrl: string | null };
  myAvatarUrl?: string | null;
  isSuperLike?: boolean;
};

type Ctx = { show: (data: MatchCelebrationData) => void };

const MatchCelebrationContext = createContext<Ctx>({ show: () => {} });

export function useMatchCelebration() {
  return useContext(MatchCelebrationContext);
}

export function MatchCelebrationProvider({
  children,
  myAvatarUrl,
}: {
  children: ReactNode;
  myAvatarUrl?: string | null;
}) {
  const [data, setData] = useState<MatchCelebrationData | null>(null);

  const show = useCallback(
    (d: MatchCelebrationData) => setData({ ...d, myAvatarUrl: d.myAvatarUrl ?? myAvatarUrl }),
    [myAvatarUrl]
  );

  return (
    <MatchCelebrationContext.Provider value={{ show }}>
      {children}
      <AnimatePresence>
        {data && (
          <MatchCelebrationModal
            key={data.matchId}
            data={data}
            onClose={() => setData(null)}
          />
        )}
      </AnimatePresence>
    </MatchCelebrationContext.Provider>
  );
}
