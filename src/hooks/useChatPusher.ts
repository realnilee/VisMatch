"use client";

import { useEffect, useRef } from "react";
import type { Channel } from "pusher-js";
import { getPusherClient } from "@/lib/pusher-client";
import {
  chatChannel, messageEvent, readEvent,
  callInitiatedEvent, callAcceptedEvent, callEndedEvent,
} from "@/lib/pusher-server";
import { useChatStore, type ChatMessage } from "@/stores/useChatStore";

type CallInfo = {
  callerId: string;
  callerName: string;
  callerAvatar: string | null;
  roomName: string;
  partnerId: string;
};

type Options = {
  matchId: string;
  currentUserId: string;
  onCallInitiated?: (info: CallInfo) => void;
  onCallAccepted?: () => void;
  onCallEnded?: () => void;
  onPresence?: (data: { isOnline: boolean; lastSeen: string | null }) => void;
};

export function useChatPusher(options: Options) {
  const { matchId, currentUserId, onCallInitiated, onCallAccepted, onCallEnded } = options;
  const channelRef = useRef<Channel | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { addMessage, markAllRead, setPartnerTyping } = useChatStore();

  const onPresenceRef = useRef(options?.onPresence);
  onPresenceRef.current = options?.onPresence;

  // Stable callback refs so useEffect doesn't re-subscribe on every render
  const callInitiatedRef = useRef(onCallInitiated);
  const callAcceptedRef = useRef(onCallAccepted);
  const callEndedRef = useRef(onCallEnded);
  callInitiatedRef.current = onCallInitiated;
  callAcceptedRef.current = onCallAccepted;
  callEndedRef.current = onCallEnded;

  useEffect(() => {
    const pusher = getPusherClient();
    const channel = pusher.subscribe(chatChannel(matchId));
    channelRef.current = channel;

    channel.bind(messageEvent, (msg: ChatMessage) => {
      addMessage(msg);
      if (msg.senderId !== currentUserId) {
        fetch(`/api/messages/${matchId}`, { method: "PATCH" }).catch(() => {});
      }
    });

    channel.bind(readEvent, ({ readBy }: { readBy: string }) => {
      if (readBy !== currentUserId) {
        markAllRead();
      }
    });

    channel.bind("client-typing", ({ userId }: { userId: string }) => {
      if (userId === currentUserId) return;
      setPartnerTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => setPartnerTyping(false), 3000);
    });

    channel.bind(callInitiatedEvent, (info: CallInfo) => {
      // Only show incoming call to the PARTNER, not the initiator
      if (info.callerId !== currentUserId) {
        callInitiatedRef.current?.(info);
      }
    });

    channel.bind(callAcceptedEvent, () => {
      callAcceptedRef.current?.();
    });

    channel.bind(callEndedEvent, () => {
      callEndedRef.current?.();
    });

    channel.bind("presence", (data: { isOnline: boolean; lastSeen: string | null }) => {
      onPresenceRef.current?.(data);
    });

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      channel.unbind_all();
      pusher.unsubscribe(chatChannel(matchId));
      channelRef.current = null;
    };
  }, [matchId, currentUserId, addMessage, markAllRead, setPartnerTyping]);

  const emitTyping = () => {
    channelRef.current?.trigger("client-typing", { userId: currentUserId });
  };

  return { emitTyping };
}
