"use client";

import { useEffect, useRef } from "react";
import type { Channel } from "pusher-js";
import { getPusherClient } from "@/lib/pusher-client";
import { chatChannel, messageEvent, readEvent } from "@/lib/pusher-server";
import { useChatStore, type ChatMessage } from "@/stores/useChatStore";

type Options = {
  matchId: string;
  currentUserId: string;
};

export function useChatPusher({ matchId, currentUserId }: Options) {
  const channelRef = useRef<Channel | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { addMessage, markAllRead, setPartnerTyping } = useChatStore();

  useEffect(() => {
    const pusher = getPusherClient();
    const channel = pusher.subscribe(chatChannel(matchId));
    channelRef.current = channel;

    channel.bind(messageEvent, (msg: ChatMessage) => {
      addMessage(msg);
      // Auto-mark as read if it's from partner
      if (msg.senderId !== currentUserId) {
        fetch(`/api/messages/${matchId}`, { method: "PATCH" }).catch(() => {});
      }
    });

    channel.bind(readEvent, ({ readBy }: { readBy: string }) => {
      if (readBy !== currentUserId) {
        markAllRead();
      }
    });

    // Typing indicator — partner sends client event
    channel.bind("client-typing", ({ userId }: { userId: string }) => {
      if (userId === currentUserId) return;
      setPartnerTyping(true);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => setPartnerTyping(false), 3000);
    });

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      channel.unbind_all();
      pusher.unsubscribe(chatChannel(matchId));
      channelRef.current = null;
    };
  }, [matchId, currentUserId, addMessage, markAllRead, setPartnerTyping]);

  // Emit typing event to partner (client-to-client via Pusher)
  const emitTyping = () => {
    channelRef.current?.trigger("client-typing", { userId: currentUserId });
  };

  return { emitTyping };
}
