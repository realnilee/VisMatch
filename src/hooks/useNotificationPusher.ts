"use client";

import { useEffect, useRef } from "react";
import type { Channel } from "pusher-js";
import { getPusherClient } from "@/lib/pusher-client";
import { userChannel, notificationEvent, matchCreatedEvent } from "@/lib/pusher-server";

export type IncomingNotification = {
  type: string;
  title: string;
  body: string;
  link: string | null;
  fromUserId: string | null;
  fromName: string | null;
  fromAvatar: string | null;
  createdAt: string;
};

type MatchPayload = {
  matchId: string;
  partner: { displayName: string | null; avatarUrl: string | null };
};

type Options = {
  userId: string;
  onNotification?: (n: IncomingNotification) => void;
  onMatch?: (payload: MatchPayload) => void;
};

export function useNotificationPusher({ userId, onNotification, onMatch }: Options) {
  const channelRef = useRef<Channel | null>(null);
  // Keep callbacks in refs to avoid re-subscribing when they change
  const onNotifRef = useRef(onNotification);
  const onMatchRef = useRef(onMatch);
  onNotifRef.current = onNotification;
  onMatchRef.current = onMatch;

  useEffect(() => {
    const pusher = getPusherClient();
    const channel = pusher.subscribe(userChannel(userId));
    channelRef.current = channel;

    channel.bind(notificationEvent, (payload: IncomingNotification) => {
      onNotifRef.current?.(payload);
    });

    channel.bind(matchCreatedEvent, (payload: MatchPayload) => {
      onMatchRef.current?.(payload);
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(userChannel(userId));
      channelRef.current = null;
    };
  }, [userId]);
}
