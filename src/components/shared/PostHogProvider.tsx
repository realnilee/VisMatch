"use client";

import { useEffect } from "react";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com";

export function PostHogProvider({ userId }: { userId: string | null }) {
  useEffect(() => {
    if (!POSTHOG_KEY || typeof window === "undefined") return;

    import("posthog-js").then(({ default: posthog }) => {
      if (!(posthog as unknown as { __initialized?: boolean }).__initialized) {
        posthog.init(POSTHOG_KEY, {
          api_host: POSTHOG_HOST,
          capture_pageview: true,
          persistence: "localStorage",
        });
        (posthog as unknown as { __initialized?: boolean }).__initialized = true;
      }

      if (userId) {
        posthog.identify(userId);
      }

      // Expose for Analytics.track()
      (window as unknown as Record<string, unknown>).posthog = posthog;
    });
  }, [userId]);

  return null;
}
