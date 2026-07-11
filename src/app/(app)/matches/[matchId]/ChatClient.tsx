"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send, Loader2, CheckCheck, Check, Video, PhoneOff, Gift } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { VerifiedBadge } from "@/components/ui/VerifiedBadge";
import { PlanBadge } from "@/components/shared/PlanBadge";
import { BlockReportMenu } from "@/components/shared/BlockReportMenu";
import { VideoCallModal, IncomingCallBanner } from "@/components/shared/VideoCallModal";
import { GiftPicker } from "@/components/shared/GiftPicker";
import type { Plan } from "@/lib/profile-utils";
import { useChatStore, type ChatMessage } from "@/stores/useChatStore";
import { useChatPusher } from "@/hooks/useChatPusher";
import type { GiftCatalogItem } from "@/server/actions/gifts";

type Partner = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  isOnline: boolean;
  lastSeen: string | null;
  isVerified: boolean;
  plan: Plan;
};

type Props = {
  matchId: string;
  currentUserId: string;
  partner: Partner;
  initialMessages: ChatMessage[];
  hasMore: boolean;
  initialCursor: string | null;
  gifts: GiftCatalogItem[];
  coinBalance: number;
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

type CallSession = { token: string; roomName: string; livekitUrl: string };
type IncomingCallInfo = { callerName: string; callerAvatar: string | null };

export function ChatClient({ matchId, currentUserId, partner, initialMessages, hasMore: initialHasMore, initialCursor, gifts, coinBalance: initialCoinBalance }: Props) {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isFirstLoad = useRef(true);

  const isNearBottom = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }, []);
  const [input, setInput] = useState("");

  // Dynamic partner presence (updated via Pusher or when bot replies)
  const [partnerOnline, setPartnerOnline] = useState(partner.isOnline);
  const [partnerLastSeen, setPartnerLastSeen] = useState(partner.lastSeen);

  // ── Gift picker state ──
  const [giftOpen, setGiftOpen] = useState(false);
  const [currentCoinBalance, setCurrentCoinBalance] = useState(initialCoinBalance);

  // ── Video call state ──
  const [callOpen, setCallOpen] = useState(false);
  const [callerSession, setCallerSession] = useState<CallSession | null>(null);
  const [joinSession, setJoinSession] = useState<CallSession | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCallInfo | null>(null);
  const [callBusy, setCallBusy] = useState(false);
  const callStartTimeRef = useRef<number | null>(null);

  const {
    messages, hasMore, nextCursor, isLoadingMore, isSending, partnerTyping,
    setInitial, prependMessages, addOptimistic, confirmOptimistic, removeOptimistic,
    setLoadingMore, setSending, reset,
  } = useChatStore();

  const endCall = useCallback(async () => {
    const duration = callStartTimeRef.current
      ? Math.floor((Date.now() - callStartTimeRef.current) / 1000)
      : 0;
    callStartTimeRef.current = null;
    await fetch(`/api/video-call/${matchId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duration, missed: false }),
    }).catch(() => {});
    setCallOpen(false);
    setCallerSession(null);
    setJoinSession(null);
    setCallBusy(false);
  }, [matchId]);

  const startCall = useCallback(async () => {
    if (callBusy) return;
    setCallBusy(true);
    try {
      const res = await fetch(`/api/video-call/${matchId}`, { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      const data: CallSession = await res.json();
      setCallerSession(data);
      setCallOpen(true);
      callStartTimeRef.current = Date.now();
    } catch {
      setCallBusy(false);
    }
  }, [matchId, callBusy]);

  const acceptCall = useCallback(async () => {
    setIncomingCall(null);
    setCallBusy(true);
    try {
      const res = await fetch(`/api/video-call/${matchId}/join`, { method: "POST" });
      if (!res.ok) throw new Error("Failed");
      const data: CallSession = await res.json();
      setJoinSession(data);
      setCallOpen(true);
      callStartTimeRef.current = Date.now();
    } catch {
      setCallBusy(false);
    }
  }, [matchId]);

  const declineCall = useCallback(async () => {
    setIncomingCall(null);
    await fetch(`/api/video-call/${matchId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ missed: true }),
    }).catch(() => {});
  }, [matchId]);

  // Re-render "X minutes ago" every 30s so it stays current without refresh
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const { emitTyping } = useChatPusher({
    matchId,
    currentUserId,
    onCallInitiated: (info) => {
      if (!callOpen) setIncomingCall({ callerName: info.callerName, callerAvatar: info.callerAvatar });
    },
    onCallAccepted: () => {},
    onCallEnded: () => {
      setCallOpen(false);
      setCallerSession(null);
      setJoinSession(null);
      setIncomingCall(null);
      setCallBusy(false);
    },
    onPresence: ({ isOnline, lastSeen }) => {
      setPartnerOnline(isOnline);
      setPartnerLastSeen(lastSeen);
    },
  });

  // Initialize store with server-fetched messages
  useEffect(() => {
    isFirstLoad.current = true;
    setInitial(initialMessages, initialHasMore, initialCursor, partner.id);
    return () => reset();
  }, [matchId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll to bottom: instant on first load, smooth on new messages only when near bottom
  useEffect(() => {
    if (messages.length === 0) return;
    if (isFirstLoad.current) {
      bottomRef.current?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
      isFirstLoad.current = false;
    } else if (isNearBottom()) {
      // Only auto-scroll if user hasn't scrolled up to read history
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, isNearBottom]); // eslint-disable-line react-hooks/exhaustive-deps

  // Infinite scroll — load older messages when scrolling to top
  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore || !nextCursor) return;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/messages/${matchId}?cursor=${nextCursor}&limit=30`);
      const data = await res.json();
      prependMessages(data.messages, data.hasMore, data.nextCursor);
    } finally {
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

  // Typing indicator
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
    emitTyping();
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
    <>
    {/* ── Gift picker ── */}
    <GiftPicker
      open={giftOpen}
      onClose={() => setGiftOpen(false)}
      receiverId={partner.id}
      receiverName={partner.displayName}
      matchId={matchId}
      currentBalance={currentCoinBalance}
      gifts={gifts}
      onBalanceChange={setCurrentCoinBalance}
    />

    {/* ── Video call modals (portals) ── */}
    <VideoCallModal
      open={callOpen}
      matchId={matchId}
      partner={{ displayName: partner.displayName, avatarUrl: partner.avatarUrl }}
      callerSession={callerSession}
      joinSession={joinSession}
      onEnd={endCall}
      receiverId={partner.id}
      currentUserId={currentUserId}
      coinBalance={currentCoinBalance}
      gifts={gifts}
    />
    <AnimatePresence>
      {incomingCall && (
        <IncomingCallBanner
          callerName={incomingCall.callerName}
          callerAvatar={incomingCall.callerAvatar}
          onAccept={acceptCall}
          onDecline={declineCall}
        />
      )}
    </AnimatePresence>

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
          onClick={() => router.push("/matches")}
          aria-label="Назад к диалогам"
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
          {partnerOnline && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-[#0A0A14] vm-online-dot" />
          )}
        </Link>

        {/* Name + status — clickable to profile */}
        <Link href={`/users/${partner.id}`} className="flex-1 min-w-0 hover:opacity-80 transition-opacity">
          <div className="flex items-center gap-1.5">
            <p className="text-white font-semibold text-sm leading-none">{partner.displayName}</p>
            {partner.isVerified && <VerifiedBadge size="sm" />}
            {(partner.plan === "PLUS" || partner.plan === "VIP") && <PlanBadge plan={partner.plan} size="sm" />}
          </div>
          <p className="text-xs mt-0.5" style={{ color: partnerOnline ? "#4ade80" : "#6b7280" }}>
            {partnerOnline ? "онлайн" : partnerLastSeen ? `был(а) ${formatLastSeen(partnerLastSeen)}` : "не в сети"}
          </p>
        </Link>

        {/* Video call button */}
        <button
          onClick={startCall}
          disabled={callBusy || callOpen}
          className="w-8 h-8 flex items-center justify-center rounded-full transition-colors disabled:opacity-40"
          style={{ color: callOpen ? "#d946ef" : "#9ca3af" }}
          aria-label="Видеозвонок"
          title="Видеозвонок"
        >
          <Video size={18} />
        </button>

        {/* Block / Report menu */}
        <BlockReportMenu
          targetUserId={partner.id}
          targetName={partner.displayName}
        />
      </div>

      {/* ── Messages — only this area scrolls ── */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-1" style={{ minHeight: 0 }}>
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
        <AnimatePresence>
          {partnerTyping && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.97 }}
              transition={{ type: "spring", damping: 20, stiffness: 280 }}
              className="flex items-end gap-2 mt-2"
            >
              {partner.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={partner.avatarUrl} alt={partner.displayName}
                  className="w-7 h-7 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                  style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", color: "#f0abfc" }}>
                  {partner.displayName[0].toUpperCase()}
                </div>
              )}
              <div className="flex items-center gap-1.5 px-4 py-3 rounded-2xl rounded-bl-sm"
                style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.08)" }}>
                <span className="vm-typing-dot w-1.5 h-1.5 rounded-full bg-gray-400" />
                <span className="vm-typing-dot w-1.5 h-1.5 rounded-full bg-gray-400" />
                <span className="vm-typing-dot w-1.5 h-1.5 rounded-full bg-gray-400" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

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
          {/* Gift button */}
          <button
            onClick={() => setGiftOpen(true)}
            className="w-9 h-9 flex items-center justify-center rounded-xl shrink-0 transition-colors"
            style={{ background: "rgba(217,70,239,0.1)", border: "1px solid rgba(217,70,239,0.2)", color: "#d946ef" }}
            aria-label="Отправить подарок"
          >
            <Gift size={16} />
          </button>
          <input
            ref={inputRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Сообщение..."
            maxLength={2000}
            aria-label="Введите сообщение"
            className="flex-1 rounded-2xl px-4 py-2.5 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)" }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.4)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isSending}
            aria-label="Отправить сообщение"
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
    </>
  );
}

// ── Gift bubble ───────────────────────────────────────────────────────────────

type GiftBubbleProps = { msg: ChatMessage; isOwn: boolean; partnerName: string };

function GiftBubble({ msg, isOwn, partnerName }: GiftBubbleProps) {
  const parts = msg.content.replace(/^__gift:|__$/g, "").split(":");
  const slug = parts[0] ?? "";
  const emoji = parts[1] ?? "🎁";
  const name = parts.slice(2).join(":") || "Подарок";
  const imageUrl = slug ? `/gifts/${slug}.webp` : null;

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} my-3`}>
      <motion.div
        initial={{ scale: 0.8, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: "spring", damping: 16, stiffness: 260 }}
        className="flex flex-col items-center gap-2 px-5 py-4 rounded-3xl max-w-[200px] text-center"
        style={isOwn
          ? { background: "linear-gradient(135deg,rgba(217,70,239,0.18),rgba(139,92,246,0.14))", border: "1px solid rgba(217,70,239,0.35)", boxShadow: "0 4px 24px rgba(217,70,239,0.12)" }
          : { background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "0 4px 16px rgba(0,0,0,0.2)" }
        }
      >
        {/* Gift icon */}
        <motion.div
          animate={{ rotate: [-3, 3, -3] }}
          transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
          className="flex items-center justify-center"
        >
          {imageUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={imageUrl} alt={name} className="w-14 h-14 object-contain drop-shadow-lg" />
            : <span className="text-4xl leading-none drop-shadow-lg">{emoji}</span>
          }
        </motion.div>
        <div>
          <p className={`text-sm font-bold ${isOwn ? "text-fuchsia-300" : "text-white"}`}>{name}</p>
          <p className="text-[10px] text-gray-500 mt-0.5">
            {isOwn ? `вы → ${partnerName}` : `${partnerName} → вам`}
          </p>
          <p className="text-[10px] text-gray-700 mt-0.5">{formatTime(msg.createdAt)}</p>
        </div>
      </motion.div>
    </div>
  );
}

// ── Call log system bubble ─────────────────────────────────────────────────────

function CallBubble({ msg }: { msg: ChatMessage }) {
  const missed = msg.content === "__call:missed__";
  const durationSec = !missed ? parseInt(msg.content.replace("__call:", "").replace("__", "")) : 0;
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="flex justify-center my-3">
      <div
        className="flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium"
        style={missed
          ? { background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }
          : { background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)", color: "#34d399" }
        }
      >
        {missed ? (
          <>
            <PhoneOff size={11} />
            Пропущенный звонок · {formatTime(msg.createdAt)}
          </>
        ) : (
          <>
            <Video size={11} />
            Видеозвонок {durationSec > 0 ? `· ${fmt(durationSec)}` : ""} · {formatTime(msg.createdAt)}
          </>
        )}
      </div>
    </div>
  );
}

// ── MessageBubble ──────────────────────────────────────────────────────────────

function MessageBubble({ msg, isOwn, isFirst, isLast, partner }: BubbleProps) {
  if (msg.content.startsWith("__call:")) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", damping: 22, stiffness: 300 }}
      >
        <CallBubble msg={msg} />
      </motion.div>
    );
  }
  if (msg.content.startsWith("__gift:")) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", damping: 20, stiffness: 280 }}
      >
        <GiftBubble msg={msg} isOwn={isOwn} partnerName={partner.displayName} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.97, x: isOwn ? 10 : -10 }}
      animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
      transition={{ type: "spring", damping: 24, stiffness: 320 }}
      className={`flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"} ${isFirst ? "mt-3" : "mt-0.5"}`}
    >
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
    </motion.div>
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
