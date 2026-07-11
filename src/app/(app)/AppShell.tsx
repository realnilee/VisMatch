"use client";

import { useEffect, useRef } from "react";
import { MatchCelebrationProvider } from "@/contexts/MatchCelebrationContext";

export function AppShell({
  children,
  myAvatarUrl,
  userId,
}: {
  children: React.ReactNode;
  myAvatarUrl?: string | null;
  userId?: string | null;
}) {
  const checkedRef = useRef(false);

  useEffect(() => {
    if (!userId || checkedRef.current) return;
    checkedRef.current = true;
    // Fire-and-forget: update login streak on first mount per session
    fetch("/api/daily-rewards", { method: "POST" }).catch(() => {});
  }, [userId]);

  return (
    <MatchCelebrationProvider myAvatarUrl={myAvatarUrl}>
      {children}
    </MatchCelebrationProvider>
  );
}
