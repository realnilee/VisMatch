"use client";

import { useEffect } from "react";

export function usePresence(userId: string | null) {
  useEffect(() => {
    if (!userId) return;

    const setOnline = () =>
      fetch("/api/presence", { method: "POST" }).catch(() => {});

    const setOffline = () =>
      fetch("/api/presence", { method: "DELETE", keepalive: true }).catch(() => {});

    const handleVisibility = () => {
      if (document.visibilityState === "visible") setOnline();
      else fetch("/api/presence", { method: "DELETE", keepalive: true }).catch(() => {});
    };

    setOnline();
    const heartbeat = setInterval(setOnline, 30_000);

    window.addEventListener("beforeunload", setOffline);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(heartbeat);
      window.removeEventListener("beforeunload", setOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
      setOffline();
    };
  }, [userId]);
}
