"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  LiveKitRoom,
  useLocalParticipant,
  useRemoteParticipants,
  useTracks,
  RoomAudioRenderer,
} from "@livekit/components-react";
// NOTE: do NOT import @livekit/components-styles — it overrides flex alignment in our custom UI
import { Track } from "livekit-client";
import { motion, AnimatePresence } from "motion/react";
import { Mic, MicOff, Video, VideoOff, PhoneOff, VideoIcon, Gift, X, Loader2 } from "lucide-react";
import { sendGift } from "@/server/actions/gifts";
import { getPusherClient } from "@/lib/pusher-client";
import { userChannel, giftReceivedEvent } from "@/lib/pusher-server";
import type { GiftCatalogItem } from "@/server/actions/gifts";

// ── Types ───────────────────────────────────────────────────────────────────

type Props = {
  open: boolean;
  matchId: string;
  partner: {
    displayName: string;
    avatarUrl: string | null;
  };
  callerSession?: { token: string; roomName: string; livekitUrl: string } | null;
  joinSession?: { token: string; roomName: string; livekitUrl: string } | null;
  onEnd: () => void;
  receiverId?: string;
  currentUserId?: string;
  coinBalance?: number;
  gifts?: GiftCatalogItem[];
};

type CallNotif = {
  giftName: string;
  giftEmoji: string;
  giftImageUrl: string | null;
  fromName: string;
  fromAvatar: string | null;
  isSent: boolean;
};

// ── Controls ─────────────────────────────────────────────────────────────────

function CallControls({ onEnd, onGiftClick, hasGifts }: {
  onEnd: () => void;
  onGiftClick?: () => void;
  hasGifts?: boolean;
}) {
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled } = useLocalParticipant();
  const toggleMic = () => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
  const toggleCamera = () => localParticipant.setCameraEnabled(!isCameraEnabled);

  return (
    <div className="flex items-center justify-center gap-4">
      <button onClick={toggleMic}
        className="w-12 h-12 rounded-full flex items-center justify-center transition-all"
        style={{
          background: isMicrophoneEnabled ? "rgba(255,255,255,0.12)" : "rgba(239,68,68,0.25)",
          border: `1px solid ${isMicrophoneEnabled ? "rgba(255,255,255,0.15)" : "rgba(239,68,68,0.5)"}`,
        }}>
        {isMicrophoneEnabled ? <Mic size={18} className="text-white" /> : <MicOff size={18} className="text-red-400" />}
      </button>

      <button onClick={onEnd}
        className="w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-95"
        style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)", boxShadow: "0 4px 20px rgba(239,68,68,0.5)" }}>
        <PhoneOff size={22} className="text-white" />
      </button>

      <button onClick={toggleCamera}
        className="w-12 h-12 rounded-full flex items-center justify-center transition-all"
        style={{
          background: isCameraEnabled ? "rgba(255,255,255,0.12)" : "rgba(239,68,68,0.25)",
          border: `1px solid ${isCameraEnabled ? "rgba(255,255,255,0.15)" : "rgba(239,68,68,0.5)"}`,
        }}>
        {isCameraEnabled ? <Video size={18} className="text-white" /> : <VideoOff size={18} className="text-red-400" />}
      </button>

      {hasGifts && (
        <button onClick={onGiftClick}
          className="w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-95"
          style={{ background: "rgba(217,70,239,0.2)", border: "1px solid rgba(217,70,239,0.45)" }}>
          <Gift size={18} className="text-fuchsia-400" />
        </button>
      )}
    </div>
  );
}

// ── Video layout ─────────────────────────────────────────────────────────────

function VideoLayout({ partner }: { partner: Props["partner"] }) {
  const remoteParticipants = useRemoteParticipants();
  const localVideoTracks = useTracks([Track.Source.Camera], { onlySubscribed: false })
    .filter((t) => t.participant.isLocal);
  const remoteVideoTracks = useTracks([Track.Source.Camera])
    .filter((t) => !t.participant.isLocal);

  const hasRemoteVideo = remoteVideoTracks.length > 0;
  const hasLocalVideo = localVideoTracks.length > 0;

  return (
    <div className="relative w-full h-full">
      {hasRemoteVideo ? (
        <video
          ref={(el) => { if (el && remoteVideoTracks[0]) remoteVideoTracks[0].publication.track?.attach(el); }}
          autoPlay playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4"
          style={{ background: "rgba(10,10,20,0.95)" }}>
          {partner.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={partner.avatarUrl} alt={partner.displayName}
              className="w-28 h-28 rounded-full object-cover ring-4 ring-fuchsia-500/30" />
          ) : (
            <div className="w-28 h-28 rounded-full flex items-center justify-center text-4xl font-bold"
              style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.3),rgba(139,92,246,0.3))", color: "#f0abfc" }}>
              {partner.displayName[0].toUpperCase()}
            </div>
          )}
          {remoteParticipants.length === 0 ? (
            <div className="flex flex-col items-center gap-2">
              <p className="text-white font-semibold">{partner.displayName}</p>
              <p className="text-gray-400 text-sm">Подключается...</p>
              <div className="flex gap-1 mt-1">
                {[0,1,2].map((i) => (
                  <div key={i} className="w-2 h-2 rounded-full bg-fuchsia-500 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <p className="text-white font-semibold">{partner.displayName}</p>
              <div className="flex items-center gap-1.5 text-gray-400 text-sm">
                <VideoOff size={13} /><span>Камера выключена</span>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="absolute bottom-24 right-4 w-24 h-32 rounded-2xl overflow-hidden"
        style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.6)", border: "2px solid rgba(255,255,255,0.12)" }}>
        {hasLocalVideo ? (
          <video
            ref={(el) => { if (el && localVideoTracks[0]) localVideoTracks[0].publication.track?.attach(el); }}
            autoPlay playsInline muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(20,20,36,0.95)" }}>
            <VideoOff size={20} className="text-gray-600" />
          </div>
        )}
      </div>

      <RoomAudioRenderer />
    </div>
  );
}

// ── In-call gift notification overlay ────────────────────────────────────────

function CallGiftNotif({ notif, onDismiss }: { notif: CallNotif; onDismiss: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -24, scale: 0.88 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -16, scale: 0.95 }}
      transition={{ type: "spring", damping: 20, stiffness: 280 }}
      className="absolute top-20 left-1/2 -translate-x-1/2 flex flex-col items-center rounded-3xl overflow-hidden"
      style={{
        zIndex: 30,
        width: "min(260px, calc(100vw - 32px))",
        background: "rgba(10,10,20,0.94)",
        border: "1px solid rgba(217,70,239,0.4)",
        boxShadow: "0 0 50px rgba(217,70,239,0.3), 0 16px 40px rgba(0,0,0,0.75)",
        backdropFilter: "blur(18px)",
      }}
    >
      <button onClick={onDismiss}
        className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full"
        style={{ background: "rgba(255,255,255,0.1)" }}>
        <X size={10} className="text-gray-400" />
      </button>

      <div className="w-full flex items-center justify-center gap-1.5 px-4 pt-3 pb-2.5"
        style={{ borderBottom: "1px solid rgba(217,70,239,0.18)" }}>
        <Gift size={11} className="text-fuchsia-400" />
        <span className="text-[11px] font-bold text-fuchsia-400 uppercase tracking-wide">
          {notif.isSent ? "Подарок отправлен" : "Новый подарок!"}
        </span>
      </div>

      <motion.div
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", damping: 14, stiffness: 240, delay: 0.06 }}
        className="pt-5 pb-3"
      >
        {notif.giftImageUrl
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={notif.giftImageUrl} alt={notif.giftName} className="w-20 h-20 object-contain" />
          : <span style={{ fontSize: 56 }}>{notif.giftEmoji}</span>
        }
      </motion.div>

      <div className="text-center px-5 pb-5">
        <p className="text-white font-bold text-sm">«{notif.giftName}»</p>
        {notif.isSent ? (
          <p className="text-gray-400 text-xs mt-1">Отправлен для {notif.fromName}</p>
        ) : (
          <div className="flex items-center justify-center gap-1.5 mt-1">
            {notif.fromAvatar && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={notif.fromAvatar} alt={notif.fromName} className="w-4 h-4 rounded-full object-cover shrink-0" />
            )}
            <p className="text-gray-400 text-xs">{notif.fromName} подарил вам!</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ── In-call gift panel ────────────────────────────────────────────────────────

function CallGiftPanel({ gifts, coinBalance, onClose, onSend }: {
  gifts: GiftCatalogItem[];
  coinBalance: number;
  onClose: () => void;
  onSend: (gift: GiftCatalogItem) => Promise<void>;
}) {
  const [sendingId, setSendingId] = useState<string | null>(null);

  const handlePick = async (gift: GiftCatalogItem) => {
    if (sendingId || coinBalance < gift.price) return;
    setSendingId(gift.id);
    try { await onSend(gift); }
    finally { setSendingId(null); }
  };

  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", damping: 28, stiffness: 320 }}
      className="absolute bottom-0 left-0 right-0 rounded-t-3xl"
      style={{
        zIndex: 20,
        background: "rgba(10,10,24,0.97)",
        border: "1px solid rgba(217,70,239,0.2)",
        borderBottom: "none",
        boxShadow: "0 -8px 40px rgba(0,0,0,0.7)",
      }}
    >
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div>
          <p className="text-white font-bold text-sm">Отправить подарок</p>
          <p className="text-gray-500 text-xs mt-0.5">Баланс: {coinBalance.toLocaleString("ru-RU")} 🪙</p>
        </div>
        <button onClick={onClose}
          className="w-8 h-8 flex items-center justify-center rounded-full"
          style={{ background: "rgba(255,255,255,0.07)" }}>
          <X size={14} className="text-gray-400" />
        </button>
      </div>

      <div className="px-4 pb-10"
        style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
        {gifts.map((gift) => {
          const affordable = coinBalance >= gift.price;
          const isSending = sendingId === gift.id;
          return (
            <button key={gift.id}
              onClick={() => handlePick(gift)}
              disabled={!affordable || !!sendingId}
              className="flex flex-col items-center gap-1.5 py-2.5 rounded-2xl transition-all active:scale-95"
              style={{
                background: affordable ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.07)",
                opacity: affordable ? 1 : 0.4,
                cursor: affordable ? "pointer" : "not-allowed",
              }}>
              {isSending
                ? <Loader2 size={28} className="text-fuchsia-400 animate-spin my-0.5" />
                : gift.imageUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={gift.imageUrl} alt={gift.name} className="w-10 h-10 object-contain" />
                  : <span style={{ fontSize: 28 }}>{gift.emoji}</span>
              }
              <span className="text-[9px] text-gray-400 text-center leading-tight line-clamp-2 px-0.5 w-full">{gift.name}</span>
              <span className="text-[9px] font-bold text-fuchsia-400">{gift.price} 🪙</span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}

// ── Room content ──────────────────────────────────────────────────────────────

function RoomContent({
  partner, matchId, receiverId, currentUserId, coinBalance: initialBalance, gifts = [], onEnd,
}: {
  partner: Props["partner"];
  matchId: string;
  receiverId?: string;
  currentUserId?: string;
  coinBalance?: number;
  gifts?: GiftCatalogItem[];
  onEnd: () => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [showGiftPanel, setShowGiftPanel] = useState(false);
  const [callNotif, setCallNotif] = useState<CallNotif | null>(null);
  const [balance, setBalance] = useState(initialBalance ?? 0);
  const notifTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!currentUserId) return;
    const pusher = getPusherClient();
    const ch = pusher.subscribe(userChannel(currentUserId));
    ch.bind(giftReceivedEvent, (payload: {
      giftName: string; giftEmoji: string; giftImageUrl: string | null;
      senderName: string; senderAvatar: string | null;
    }) => {
      triggerNotif({
        giftName: payload.giftName,
        giftEmoji: payload.giftEmoji,
        giftImageUrl: payload.giftImageUrl,
        fromName: payload.senderName,
        fromAvatar: payload.senderAvatar,
        isSent: false,
      });
    });
    return () => {
      ch.unbind(giftReceivedEvent);
      pusher.unsubscribe(userChannel(currentUserId));
    };
  }, [currentUserId]);

  const triggerNotif = (n: CallNotif) => {
    setCallNotif(n);
    if (notifTimerRef.current) clearTimeout(notifTimerRef.current);
    notifTimerRef.current = setTimeout(() => setCallNotif(null), 5000);
  };

  const handleSendGift = async (gift: GiftCatalogItem) => {
    if (!receiverId) return;
    const result = await sendGift({ receiverId, giftId: gift.id, matchId });
    if (!result.error) {
      setBalance(result.newBalance ?? balance - gift.price);
      setShowGiftPanel(false);
      triggerNotif({
        giftName: gift.name,
        giftEmoji: gift.emoji,
        giftImageUrl: gift.imageUrl ?? null,
        fromName: partner.displayName,
        fromAvatar: partner.avatarUrl,
        isSent: true,
      });
    }
  };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" }}>
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, zIndex: 10,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "16px 16px 12px",
        background: "linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, transparent 100%)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#4ade80", animation: "pulse 2s infinite" }} />
          <span style={{ color: "#fff", fontSize: 14, fontWeight: 600 }}>{partner.displayName}</span>
        </div>
        <span style={{ color: "#9ca3af", fontSize: 14, fontFamily: "monospace" }}>{fmt(elapsed)}</span>
      </div>

      <div style={{ flex: 1, position: "relative" }}>
        <VideoLayout partner={partner} />

        <AnimatePresence>
          {callNotif && (
            <CallGiftNotif notif={callNotif} onDismiss={() => setCallNotif(null)} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showGiftPanel && (
            <CallGiftPanel
              gifts={gifts}
              coinBalance={balance}
              onClose={() => setShowGiftPanel(false)}
              onSend={handleSendGift}
            />
          )}
        </AnimatePresence>
      </div>

      <div style={{
        flexShrink: 0, display: "flex", justifyContent: "center", alignItems: "center",
        padding: "24px 16px 36px",
        background: "linear-gradient(to top, rgba(0,0,0,0.88) 0%, transparent 100%)",
      }}>
        <CallControls
          onEnd={onEnd}
          hasGifts={!!receiverId && gifts.length > 0}
          onGiftClick={() => setShowGiftPanel((v) => !v)}
        />
      </div>
    </div>
  );
}

// ── LiveKit wrapper ───────────────────────────────────────────────────────────

function CallContent({
  session, partner, matchId, receiverId, currentUserId, coinBalance, gifts, onEnd,
}: {
  session: { token: string; livekitUrl: string };
  partner: Props["partner"];
  matchId: string;
  receiverId?: string;
  currentUserId?: string;
  coinBalance?: number;
  gifts?: GiftCatalogItem[];
  onEnd: () => void;
}) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#0A0A14" }}>
      <LiveKitRoom
        token={session.token}
        serverUrl={session.livekitUrl}
        video audio connect
        style={{ position: "absolute", inset: 0, background: "transparent" }}
      >
        <RoomContent
          partner={partner}
          matchId={matchId}
          receiverId={receiverId}
          currentUserId={currentUserId}
          coinBalance={coinBalance}
          gifts={gifts}
          onEnd={onEnd}
        />
      </LiveKitRoom>
    </div>
  );
}

// ── Portal ────────────────────────────────────────────────────────────────────

export function VideoCallModal({
  open, matchId, partner, callerSession, joinSession, onEnd,
  receiverId, currentUserId, coinBalance, gifts,
}: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  const session = callerSession ?? joinSession ?? null;

  return createPortal(
    <AnimatePresence>
      {open && session && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0"
          style={{ zIndex: 9999 }}
        >
          <CallContent
            session={session}
            partner={partner}
            matchId={matchId}
            receiverId={receiverId}
            currentUserId={currentUserId}
            coinBalance={coinBalance}
            gifts={gifts}
            onEnd={onEnd}
          />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

// ── Incoming call banner ──────────────────────────────────────────────────────

type IncomingCallBannerProps = {
  callerName: string;
  callerAvatar: string | null;
  onAccept: () => void;
  onDecline: () => void;
};

export function IncomingCallBanner({ callerName, callerAvatar, onAccept, onDecline }: IncomingCallBannerProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0, y: -80 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -80 }}
      transition={{ type: "spring", damping: 24, stiffness: 300 }}
      className="fixed top-4 inset-x-4 max-w-sm mx-auto rounded-2xl px-4 py-3 flex items-center gap-3"
      style={{
        zIndex: 9998,
        background: "rgba(13,13,26,0.97)",
        border: "1px solid rgba(217,70,239,0.3)",
        boxShadow: "0 8px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(217,70,239,0.1)",
        backdropFilter: "blur(20px)",
      }}
    >
      {callerAvatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={callerAvatar} alt={callerName}
          className="w-11 h-11 rounded-full object-cover shrink-0 ring-2 ring-fuchsia-500/40" />
      ) : (
        <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 text-lg font-bold"
          style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.35),rgba(139,92,246,0.35))", color: "#f0abfc" }}>
          {callerName[0].toUpperCase()}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-semibold leading-none mb-0.5 truncate">{callerName}</p>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-fuchsia-500 animate-pulse" />
          <p className="text-fuchsia-400 text-xs">Входящий видеозвонок</p>
        </div>
      </div>

      <button onClick={onDecline}
        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95"
        style={{ background: "rgba(239,68,68,0.2)", border: "1px solid rgba(239,68,68,0.4)" }}>
        <PhoneOff size={16} className="text-red-400" />
      </button>

      <button onClick={onAccept}
        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95"
        style={{ background: "linear-gradient(135deg, #10b981, #059669)", boxShadow: "0 2px 12px rgba(16,185,129,0.4)" }}>
        <VideoIcon size={16} className="text-white" />
      </button>
    </motion.div>,
    document.body
  );
}
