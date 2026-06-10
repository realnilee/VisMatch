"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send, Loader2, CheckCheck, Check } from "lucide-react";
import Link from "next/link";
import { useChatStore, type ChatMessage } from "@/stores/useChatStore";
import { useChatPusher } from "@/hooks/useChatPusher";

type Partner = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  isOnline: boolean;
  lastSeen: string | null;
};

type Props = {
  matchId: string;
  currentUserId: string;
  partner: Partner;
  initialMessages: ChatMessage[];
  hasMore: boolean;
  initialCursor: string | null;
};

type BubbleProps = {
  msg: ChatMessage;
  isOwn: boolean;
  isFirst: boolean;
  isLast: boolean;
  partner: Partner;
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

function formatLastSeen(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diffMin < 1) return "только что";
  if (diffMin < 60) return `${diffMin} мин назад`;
  if (diffMin < 1440) return `сегодня в ${d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
}

export function ChatClient({ matchId, currentUserId, partner, initialMessages, hasMore: initialHasMore, initialCursor }: Props) {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);
  const [input, setInput] = useState("");

  const {
    messages, hasMore, nextCursor, isLoadingMore, isSending, partnerTyping,
    setInitial, prependMessages, addOptimistic, confirmOptimistic, removeOptimistic,
    setLoadingMore, setSending, reset,
  } = useChatStore();

  const { emitTyping } = useChatPusher({ matchId, currentUserId });

  // Initialize store with server-fetched messages
  useEffect(() => {
    setInitial(initialMessages, initialHasMore, initialCursor, partner.id);
    return () => reset();
  }, [matchId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll to bottom on initial load and new messages
  useEffect(() => {
    if (isFirstLoad.current) {
      bottomRef.current?.scrollIntoView();
      isFirstLoad.current = false;
      return;
    }
    const lastMsg = messages[messages.length - 1];
    // Only auto-scroll if the last message is from current user or we're near bottom
    if (lastMsg?.senderId === currentUserId) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Infinite scroll — load older messages when scrolling to top
  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || !nextCursor) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/messages/${matchId}?cursor=${nextCursor}&limit=30`);
      const data = await res.json();
      prependMessages(data.messages, data.hasMore, data.nextCursor);
    } catch {
      setLoadingMore(false);
    }
  }, [isLoadingMore, hasMore, nextCursor, matchId, setLoadingMore, prependMessages]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore(); },
      { threshold: 0.1 }
    );
    const el = topRef.current;
    if (el) observer.observe(el);
    return () => { if (el) observer.unobserve(el); };
  }, [loadMore]);

  // Typing indicator — debounced
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    emitTyping();
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {}, 2000);
  };

  const sendMessage = useCallback(async () => {
    const content = input.trim();
    if (!content || isSending) return;

    const tempId = `temp-${Date.now()}`;
    setInput("");
    setSending(true);
    addOptimistic(tempId, content, currentUserId);

    // Scroll to bottom immediately (optimistic)
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);

    try {
      const res = await fetch(`/api/messages/${matchId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error("Failed");
      const confirmed: ChatMessage = await res.json();
      confirmOptimistic(tempId, { ...confirmed, createdAt: confirmed.createdAt });
    } catch {
      removeOptimistic(tempId);
      setInput(content); // Restore input on failure
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }, [input, isSending, matchId, currentUserId, addOptimistic, confirmOptimistic, removeOptimistic, setSending]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Group messages by date
  const grouped = groupByDate(messages);

  // The chat occupies the full viewport minus the app header (h-16 = 64px).
  // On mobile also minus bottom nav (h-16 = 64px). This creates a self-contained
  // scroll container so the document never scrolls — only messages do.
  return (
    <div className="flex flex-col overflow-hidden h-full min-h-0" style={{ background: "#0A0A14" }}>
      {/* ── Chat header — always visible, never scrolls ── */}
      <div
        className="flex items-center gap-3 px-4 shrink-0 border-b"
        style={{
          height: "56px",
          background: "rgba(10,10,20,0.92)",
          borderColor: "rgba(255,255,255,0.06)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
        }}
      >
        <button
          onClick={() => {
            // router.back() if there's history, otherwise fall back to /matches
            if (window.history.length > 1) {
              router.back();
            } else {
              router.push("/matches");
            }
          }}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/5 transition-colors text-gray-400 shrink-0"
        >
          <ArrowLeft size={18} />
        </button>

        {/* Avatar — clickable to profile */}
        <Link href={`/users/${partner.id}`} className="relative shrink-0 focus:outline-none">
          {partner.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={partner.avatarUrl} alt={partner.displayName}
              className="w-9 h-9 rounded-full object-cover hover:ring-2 hover:ring-fuchsia-500/50 transition-all" />
          ) : (
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold hover:ring-2 hover:ring-fuchsia-500/50 transition-all"
              style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.4), rgba(139,92,246,0.4))", color: "#f0abfc" }}
            >
              {partner.displayName[0].toUpperCase()}
            </div>
          )}
          {partner.isOnline && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-[#0A0A14]" />
          )}
        </Link>

        {/* Name + status — clickable to profile */}
        <Link href={`/users/${partner.id}`} className="flex-1 min-w-0 hover:opacity-80 transition-opacity">
          <p className="text-white font-semibold text-sm leading-none">{partner.displayName}</p>
          <p className="text-xs mt-0.5" style={{ color: partner.isOnline ? "#4ade80" : "#6b7280" }}>
            {partner.isOnline ? "онлайн" : partner.lastSeen ? `был(а) ${formatLastSeen(partner.lastSeen)}` : "не в сети"}
          </p>
        </Link>
      </div>

      {/* ── Messages — only this area scrolls ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1" style={{ minHeight: 0 }}>
        {/* Infinite scroll sentinel */}
        <div ref={topRef} className="h-1" />

        {isLoadingMore && (
          <div className="flex justify-center py-3">
            <Loader2 size={16} className="text-gray-600 animate-spin" />
          </div>
        )}

        {grouped.map(({ date, msgs }) => (
          <div key={date}>
            {/* Date separator */}
            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
              <span className="text-[11px] text-gray-600 shrink-0">{date}</span>
              <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
            </div>

            {msgs.map((msg, i) => {
              const isOwn = msg.senderId === currentUserId;
              const prevMsg = msgs[i - 1];
              const nextMsg = msgs[i + 1];
              const isFirst = !prevMsg || prevMsg.senderId !== msg.senderId;
              const isLast = !nextMsg || nextMsg.senderId !== msg.senderId;

              return (
                <MessageBubble
                  key={msg.id}
                  msg={msg}
                  isOwn={isOwn}
                  isFirst={isFirst}
                  isLast={isLast}
                  partner={partner}
                />
              );
            })}
          </div>
        ))}

        {/* Typing indicator */}
        {partnerTyping && (
          <div className="flex items-end gap-2 mt-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
              style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", color: "#f0abfc" }}>
              {partner.displayName[0].toUpperCase()}
            </div>
            <div className="flex items-center gap-1 px-3 py-2.5 rounded-2xl rounded-bl-sm"
              style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        )}

        {/* Empty state */}
        {messages.length === 0 && !isLoadingMore && (
          <div className="flex flex-col items-center justify-center h-full gap-4 py-16 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.15), rgba(139,92,246,0.15))", border: "1px solid rgba(217,70,239,0.2)" }}>
              {partner.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={partner.avatarUrl} alt={partner.displayName} className="w-16 h-16 rounded-full object-cover" />
              ) : (
                <span className="text-2xl font-bold" style={{ color: "#f0abfc" }}>
                  {partner.displayName[0].toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <p className="text-white font-semibold text-base">{partner.displayName}</p>
              <p className="text-gray-500 text-sm mt-1">Начни разговор первым 👋</p>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input — pinned to bottom, pb accounts for mobile bottom nav ── */}
      <div
        className="shrink-0 px-4 pt-3 pb-3 sm:pb-3"
        style={{
          background: "rgba(10,10,20,0.92)",
          borderTop: "1px solid rgba(255,255,255,0.06)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
        }}
      >
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Сообщение..."
            maxLength={2000}
            className="flex-1 rounded-2xl px-4 py-2.5 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.4)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isSending}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all active:scale-95 shrink-0 disabled:opacity-40"
            style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
          >
            {isSending
              ? <Loader2 size={16} className="text-white animate-spin" />
              : <Send size={16} className="text-white" />}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── MessageBubble ──────────────────────────────────────────────────────────────

function MessageBubble({ msg, isOwn, isFirst, isLast, partner }: BubbleProps) {
  return (
    <div className={`flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"} ${isFirst ? "mt-3" : "mt-0.5"}`}>
      {/* Partner avatar — only on last message in a group */}
      {!isOwn && (
        <div className="w-6 shrink-0 mb-0.5">
          {isLast ? (
            partner.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={partner.avatarUrl} alt={partner.displayName}
                className="w-6 h-6 rounded-full object-cover" />
            ) : (
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.4), rgba(139,92,246,0.4))", color: "#f0abfc" }}>
                {partner.displayName[0].toUpperCase()}
              </div>
            )
          ) : null}
        </div>
      )}

      <div
        className={`max-w-[72%] px-3.5 py-2 text-sm leading-relaxed break-words ${
          isOwn
            ? `rounded-2xl ${isFirst ? "rounded-tr-sm" : ""} rounded-br-sm`
            : `rounded-2xl ${isFirst ? "rounded-tl-sm" : ""} rounded-bl-sm`
        } ${msg.pending ? "opacity-55" : ""}`}
        style={
          isOwn
            ? { background: "linear-gradient(135deg, rgba(217,70,239,0.38), rgba(139,92,246,0.38))", border: "1px solid rgba(217,70,239,0.28)", color: "#fff" }
            : { background: "rgba(255,255,255,0.075)", border: "1px solid rgba(255,255,255,0.07)", color: "#e5e7eb" }
        }
      >
        <span>{msg.content}</span>
        <span className={`text-[10px] ml-2 select-none whitespace-nowrap align-bottom inline-flex items-center gap-0.5 ${isOwn ? "text-white/35" : "text-gray-600"}`}>
          {formatTime(msg.createdAt)}
          {isOwn && !msg.pending && (
            msg.isRead
              ? <CheckCheck size={10} className="text-fuchsia-400" />
              : <Check size={10} className="text-white/25" />
          )}
        </span>
      </div>
    </div>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────────

type DateGroup = { date: string; msgs: ChatMessage[] };

function groupByDate(messages: ChatMessage[]): DateGroup[] {
  const groups: DateGroup[] = [];
  const now = new Date();

  for (const msg of messages) {
    const d = new Date(msg.createdAt);
    let label: string;

    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    if (isToday) label = "Сегодня";
    else if (isYesterday) label = "Вчера";
    else label = d.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });

    const last = groups[groups.length - 1];
    if (last?.date === label) {
      last.msgs.push(msg);
    } else {
      groups.push({ date: label, msgs: [msg] });
    }
  }

  return groups;
}
