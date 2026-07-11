"use client";

import { usePresence } from "@/hooks/usePresence";

export function PresenceTracker({ userId }: { userId: string }) {
  usePresence(userId);
  return null;
}
