import { create } from "zustand";

export type ChatMessage = {
  id: string;
  content: string;
  senderId: string;
  isRead: boolean;
  createdAt: string;
  // Optimistic messages have a temp id starting with "temp-"
  pending?: boolean;
};

type ChatState = {
  messages: ChatMessage[];
  hasMore: boolean;
  nextCursor: string | null;
  isLoadingMore: boolean;
  isSending: boolean;
  partnerTyping: boolean;
  partnerId: string | null;

  // Actions
  setInitial: (messages: ChatMessage[], hasMore: boolean, nextCursor: string | null, partnerId: string) => void;
  prependMessages: (messages: ChatMessage[], hasMore: boolean, nextCursor: string | null) => void;
  addMessage: (message: ChatMessage) => void;
  addOptimistic: (tempId: string, content: string, senderId: string) => void;
  confirmOptimistic: (tempId: string, confirmed: ChatMessage) => void;
  removeOptimistic: (tempId: string) => void;
  markAllRead: () => void;
  setPartnerTyping: (typing: boolean) => void;
  setLoadingMore: (v: boolean) => void;
  setSending: (v: boolean) => void;
  reset: () => void;
};

const INITIAL: Omit<ChatState, keyof { setInitial: unknown; prependMessages: unknown; addMessage: unknown; addOptimistic: unknown; confirmOptimistic: unknown; removeOptimistic: unknown; markAllRead: unknown; setPartnerTyping: unknown; setLoadingMore: unknown; setSending: unknown; reset: unknown }> = {
  messages: [],
  hasMore: false,
  nextCursor: null,
  isLoadingMore: false,
  isSending: false,
  partnerTyping: false,
  partnerId: null,
};

export const useChatStore = create<ChatState>((set, get) => ({
  ...INITIAL,

  setInitial: (messages, hasMore, nextCursor, partnerId) =>
    set({ messages, hasMore, nextCursor, partnerId }),

  prependMessages: (messages, hasMore, nextCursor) =>
    set((s) => ({
      messages: [...messages, ...s.messages],
      hasMore,
      nextCursor,
      isLoadingMore: false,
    })),

  addMessage: (message) =>
    set((s) => {
      // Deduplicate — Pusher may echo back our own optimistic message
      if (s.messages.some((m) => m.id === message.id)) return s;
      // Replace matching optimistic message if content matches
      const optimisticIdx = s.messages.findIndex(
        (m) => m.pending && m.content === message.content && m.senderId === message.senderId
      );
      if (optimisticIdx !== -1) {
        const next = [...s.messages];
        next[optimisticIdx] = message;
        return { messages: next };
      }
      return { messages: [...s.messages, message] };
    }),

  addOptimistic: (tempId, content, senderId) =>
    set((s) => ({
      messages: [
        ...s.messages,
        {
          id: tempId,
          content,
          senderId,
          isRead: false,
          createdAt: new Date().toISOString(),
          pending: true,
        },
      ],
    })),

  confirmOptimistic: (tempId, confirmed) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === tempId ? confirmed : m)),
    })),

  removeOptimistic: (tempId) =>
    set((s) => ({ messages: s.messages.filter((m) => m.id !== tempId) })),

  markAllRead: () =>
    set((s) => ({
      messages: s.messages.map((m) => ({ ...m, isRead: true })),
    })),

  setPartnerTyping: (typing) => set({ partnerTyping: typing }),
  setLoadingMore: (v) => set({ isLoadingMore: v }),
  setSending: (v) => set({ isSending: v }),
  reset: () => set(INITIAL),
}));
