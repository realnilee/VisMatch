"use client";

import { useEffect } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

interface TurnstileWidgetProps {
  onSuccess: (token: string) => void;
  onError?:  () => void;
  onExpire?: () => void;
  className?: string;
}

export function TurnstileWidget({ onSuccess, onError, onExpire, className }: TurnstileWidgetProps) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const isDev   = process.env.NODE_ENV === "development";

  // In development always bypass — Turnstile requires a live domain and can't load on localhost.
  // Server-side validateTurnstile() accepts "__dev_bypass__" outside production.
  useEffect(() => {
    if (!siteKey || isDev) onSuccess("__dev_bypass__");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!siteKey || isDev) return null;

  return (
    <div className={className}>
      <Turnstile
        siteKey={siteKey}
        onSuccess={onSuccess}
        onError={onError}
        onExpire={onExpire}
        options={{ theme: "dark", size: "flexible" }}
      />
    </div>
  );
}
