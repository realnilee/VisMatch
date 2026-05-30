"use client";

import { useEffect, useRef } from "react";
import { getPusherClient } from "@/lib/pusher-client";
import { rouletteChannel, matchFoundEvent, partnerLeftEvent } from "@/lib/pusher-server";
import { useRouletteStore, type RouletteSession } from "@/stores/useRouletteStore";

export function useRoulettePusher(userId: string) {
  const channelRef = useRef<ReturnType<typeof getPusherClient>["subscribe"] extends (...args: unknown[]) => infer R ? R : never | null>(null);
  const { setSession, setStage } = useRouletteStore();

  useEffect(() => {
    if (!userId) return;

    const pusher = getPusherClient();
    const channel = pusher.subscribe(rouletteChannel(userId));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    channelRef.current = channel as any;

    channel.bind(matchFoundEvent, (data: RouletteSession) => {
      setSession(data);
    });

    channel.bind(partnerLeftEvent, () => {
      setStage("partner_left");
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(rouletteChannel(userId));
    };
  }, [userId, setSession, setStage]);
}
