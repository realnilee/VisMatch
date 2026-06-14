"use client";

import { useEffect } from "react";

// Pings /api/ping every 4 minutes to prevent Supabase free tier from sleeping
export function DbKeepAlive() {
  useEffect(() => {
    const ping = () => fetch("/api/ping").catch(() => {});
    ping();
    const id = setInterval(ping, 4 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  return null;
}
