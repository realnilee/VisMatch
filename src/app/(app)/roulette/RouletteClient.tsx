"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  LiveKitRoom,
  VideoTrack,
  AudioTrack,
  useLocalParticipant,
  useRemoteParticipants,
  useConnectionState,
  useTracks,
  RoomAudioRenderer,
} from "@livekit/components-react";
import "@livekit/components-styles";
import { Track, ConnectionState } from "livekit-client";
import {
  Mic, MicOff, Video, VideoOff, SkipForward,
  PhoneOff, Send, Shield, Clock, ChevronRight, X,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { FeedFilters, type FilterState } from "@/components/feed/FeedFilters";
import { useRouletteStore } from "@/stores/useRouletteStore";
import { useRoulettePusher } from "@/hooks/useRoulettePusher";

// ── Types ──────────────────────────────────────────────────────────────────────

type Props = {
  currentUserId: string;
  livekitUrl: string;
};

type RouletteChatMsg = { from: "me" | "them"; text: string; id: string };

const RULES_SECTIONS = [
  { title: "1. Общие положения", body: "Чат-рулетка является сервисом для общения совершеннолетних пользователей (18+). Используя чат-рулетку, вы подтверждаете, что вам исполнилось 18 лет и осознаёте, что в чатах возможен контент откровенного и сексуального характера." },
  { title: "2. Что запрещено", body: "Участие несовершеннолетних. Запись видео/аудио без согласия всех участников. Распространение материалов из чата. Харассмент, угрозы, шантаж. Демонстрация незаконного контента. Реклама и спам." },
  { title: "3. Ответственность", body: "Чат-рулетка — приватное пространство между двумя пользователями. Вы несёте полную ответственность за своё поведение. Если видите нарушение — нажмите «Пожаловаться»." },
  { title: "4. Защита", body: "Запрещается использовать программы для записи экрана. На видео присутствует динамический watermark. Сервис вправе прекратить чат или заблокировать аккаунт без объяснений." },
  { title: "5. Последствия нарушений", body: "Временная или перманентная блокировка. Передача данных правоохранительным органам (особенно в случаях с несовершеннолетними)." },
];

// ── Main Component ─────────────────────────────────────────────────────────────

export function RouletteClient({ currentUserId, livekitUrl }: Props) {
  const { stage, session, setStage, setSession, setError, reset } = useRouletteStore();
  const [rulesOpen, setRulesOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Subscribe to Pusher for real-time match notifications
  useRoulettePusher(currentUserId);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearInterval(pollRef.current ?? undefined);
      fetch("/api/roulette/leave", { method: "POST" }).catch(() => {});
      reset();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startSearch = useCallback(async () => {
    setStage("searching");
    setError(null);

    try {
      const res = await fetch("/api/roulette/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filters }),
      });
      const data = await res.json();

      if (data.status === "matched") {
        setSession(data);
        return;
      }

      // Status = "waiting" — poll for match (Pusher is primary, polling is fallback)
      pollRef.current = setInterval(async () => {
        try {
          const r = await fetch("/api/roulette/status");
          const d = await r.json();
          if (d.status === "matched") {
            clearInterval(pollRef.current!);
            setSession(d);
          }
        } catch {
          // Network error — keep polling
        }
      }, 3000);
    } catch {
      setError("Ошибка подключения. Попробуй ещё раз.");
      setStage("lobby");
    }
  }, [filters, setStage, setSession, setError]);

  const cancelSearch = useCallback(async () => {
    clearInterval(pollRef.current ?? undefined);
    await fetch("/api/roulette/leave", { method: "POST" }).catch(() => {});
    setStage("lobby");
  }, [setStage]);

  const handleNext = useCallback(async () => {
    clearInterval(pollRef.current ?? undefined);
    await fetch("/api/roulette/leave", { method: "POST" }).catch(() => {});
    reset();
    // Small delay so LiveKit room disconnects cleanly
    setTimeout(() => startSearch(), 400);
  }, [startSearch, reset]);

  const handleEnd = useCallback(async () => {
    clearInterval(pollRef.current ?? undefined);
    await fetch("/api/roulette/leave", { method: "POST" }).catch(() => {});
    reset();
  }, [reset]);

  // ── LOBBY ────────────────────────────────────────────────────────────────────
  if (stage === "lobby" || stage === "partner_left") {
    return (
      <>
        <div className="min-h-[calc(100vh-56px)] flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-sm">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center text-center mb-8"
            >
              <div className="relative mb-5">
                <div className="w-24 h-24 rounded-3xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.35)" }}>
                  <Video size={40} className="text-fuchsia-400" />
                </div>
                <div className="absolute inset-0 rounded-3xl animate-ping opacity-20"
                  style={{ background: "rgba(217,70,239,0.3)", animationDuration: "2s" }} />
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">Видео-рулетка</h1>
              {stage === "partner_left" ? (
                <p className="text-amber-400 text-sm">Собеседник покинул чат</p>
              ) : (
                <p className="text-gray-400 text-sm leading-relaxed">
                  Знакомься с новыми людьми прямо сейчас.<br />
                  Живое общение — каждый следующий может стать особенным.
                </p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="flex justify-center mb-5"
            >
              <FeedFilters onChange={setFilters} />
            </motion.div>

            <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl mb-5 text-xs text-gray-500"
              style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <Shield size={13} className="text-fuchsia-500 mt-0.5 shrink-0" />
              Запись видео-звонков запрещена. Нарушители блокируются навсегда.
            </div>

            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              onClick={startSearch}
              className="w-full py-4 rounded-2xl text-white font-bold text-base flex items-center justify-center gap-2.5 transition-all active:scale-95"
              style={{ background: "linear-gradient(135deg, #D946EF, #8B5CF6)", boxShadow: "0 0 30px rgba(217,70,239,0.35)" }}
            >
              <Video size={20} />
              {stage === "partner_left" ? "Найти следующего" : "Начать"}
              <ChevronRight size={18} />
            </motion.button>

            <p className="text-center text-xs text-gray-600 mt-3">
              Нажимая «Начать», вы соглашаетесь с{" "}
              <button onClick={() => setRulesOpen(true)} className="text-gray-500 underline hover:text-gray-400 transition-colors">
                правилами чат-рулетки
              </button>
            </p>
          </div>
        </div>

        <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      </>
    );
  }

  // ── SEARCHING ────────────────────────────────────────────────────────────────
  if (stage === "searching") {
    return (
      <div className="min-h-[calc(100vh-56px)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-6 text-center px-4">
          <div className="relative w-24 h-24">
            <div className="absolute inset-0 rounded-full border-2 border-fuchsia-500/20 animate-ping" style={{ animationDuration: "1.5s" }} />
            <div className="absolute inset-0 rounded-full border-2 border-fuchsia-500/10 animate-ping" style={{ animationDuration: "2.2s" }} />
            <div className="w-24 h-24 rounded-full flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))", border: "1px solid rgba(217,70,239,0.4)" }}>
              <div className="w-6 h-6 rounded-full border-2 border-fuchsia-400 border-t-transparent animate-spin" />
            </div>
          </div>
          <div>
            <p className="text-white font-semibold text-lg">Ищем собеседника…</p>
            <p className="text-gray-500 text-sm mt-1">Применяем твои фильтры</p>
          </div>
          <button onClick={cancelSearch}
            className="px-5 py-2 rounded-full text-sm text-gray-400 hover:text-white transition-colors"
            style={{ border: "1px solid rgba(255,255,255,0.1)" }}>
            Отмена
          </button>
        </div>
      </div>
    );
  }

  // ── CONNECTED — LiveKit Room ──────────────────────────────────────────────────
  if (stage === "connected" && session) {
    return (
      <LiveKitRoom
        serverUrl={session.livekitUrl || livekitUrl}
        token={session.token}
        connect={true}
        video={true}
        audio={true}
        onDisconnected={() => {
          // Room disconnected — go back to lobby
          reset();
        }}
        style={{ height: "100%" }}
      >
        <RoomAudioRenderer />
        <RouletteRoom
          partner={session.partner}
          onNext={handleNext}
          onEnd={handleEnd}
        />
      </LiveKitRoom>
    );
  }

  return null;
}

// ── RouletteRoom — renders inside LiveKitRoom context ─────────────────────────

type RouletteRoomProps = {
  partner: { displayName: string; avatarUrl: string | null; city: string | null; age: number | null };
  onNext: () => void;
  onEnd: () => void;
};

function RouletteRoom({ partner, onNext, onEnd }: RouletteRoomProps) {
  const { localParticipant } = useLocalParticipant();
  const remoteParticipants = useRemoteParticipants();
  const connectionState = useConnectionState();
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [messages, setMessages] = useState<RouletteChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [timer, setTimer] = useState(0);
  const chatRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // All published tracks
  const remoteTracks = useTracks([Track.Source.Camera, Track.Source.Microphone], {
    onlySubscribed: true,
  });
  const localTracks = useTracks([Track.Source.Camera], {
    onlySubscribed: false,
  });

  const remoteVideoTrack = remoteTracks.find(
    (t) => t.source === Track.Source.Camera && !t.participant.isLocal
  );
  const localVideoTrack = localTracks.find(
    (t) => t.source === Track.Source.Camera && t.participant.isLocal
  );

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(timerRef.current!);
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  // LiveKit data channel for in-call text chat
  useEffect(() => {
    const handler = (payload: Uint8Array) => {
      try {
        const msg = JSON.parse(new TextDecoder().decode(payload));
        if (msg.type === "chat") {
          setMessages((prev) => [...prev, { from: "them", text: msg.text, id: msg.id }]);
        }
      } catch { /* ignore malformed */ }
    };
    remoteParticipants.forEach((p) => p.on("dataReceived", handler));
    return () => { remoteParticipants.forEach((p) => p.off("dataReceived", handler)); };
  }, [remoteParticipants]);

  const toggleMic = async () => {
    await localParticipant.setMicrophoneEnabled(!micEnabled);
    setMicEnabled((v) => !v);
  };

  const toggleCam = async () => {
    await localParticipant.setCameraEnabled(!camEnabled);
    setCamEnabled((v) => !v);
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const msg = { type: "chat", text: input.trim(), id: Date.now().toString() };
    const encoded = new TextEncoder().encode(JSON.stringify(msg));
    localParticipant.publishData(encoded, { reliable: true });
    setMessages((prev) => [...prev, { from: "me", text: input.trim(), id: msg.id }]);
    setInput("");
  };

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const isConnecting = connectionState === ConnectionState.Connecting || connectionState === ConnectionState.Reconnecting;

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-56px)] gap-0">
      {/* Video area */}
      <div className="relative flex-1 min-h-0 bg-black flex flex-col">

        {/* Remote video (partner) — full background */}
        <div className="absolute inset-0 bg-black">
          {remoteVideoTrack ? (
            <VideoTrack
              trackRef={remoteVideoTrack}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center flex-col gap-3"
              style={{ background: "linear-gradient(135deg, #0a0a14, #0d0d1a)" }}>
              {isConnecting ? (
                <>
                  <div className="w-8 h-8 rounded-full border-2 border-fuchsia-400 border-t-transparent animate-spin" />
                  <p className="text-gray-500 text-sm">Подключаемся…</p>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold"
                    style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.3), rgba(139,92,246,0.3))", color: "#f0abfc" }}>
                    {partner.displayName[0].toUpperCase()}
                  </div>
                  <p className="text-gray-500 text-sm">Камера выключена</p>
                </>
              )}
            </div>
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, transparent 20%, transparent 65%, rgba(0,0,0,0.75) 100%)" }} />
        </div>

        {/* Top bar */}
        <div className="relative z-10 flex items-center justify-between px-4 pt-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
              style={{ background: "linear-gradient(135deg, rgba(217,70,239,0.4), rgba(139,92,246,0.4))", color: "#f0abfc" }}>
              {partner.displayName[0].toUpperCase()}
            </div>
            <div>
              <p className="text-white font-semibold text-sm leading-none">
                {partner.displayName}{partner.age ? `, ${partner.age}` : ""}
              </p>
              {partner.city && <p className="text-gray-400 text-xs mt-0.5">{partner.city}</p>}
            </div>
          </div>

          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono"
            style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}>
            <Clock size={10} />
            {fmt(timer)}
          </div>
        </div>

        {/* Local video PiP */}
        <div className="absolute bottom-24 right-4 z-20">
          <div className="w-28 h-36 rounded-2xl overflow-hidden shadow-2xl"
            style={{ border: "2px solid rgba(217,70,239,0.5)", background: "#0a0a14" }}>
            {localVideoTrack && camEnabled ? (
              <VideoTrack
                trackRef={localVideoTrack}
                className="w-full h-full object-cover"
                style={{ transform: "scaleX(-1)" }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(0,0,0,0.8)" }}>
                <VideoOff size={18} className="text-gray-600" />
              </div>
            )}
          </div>
        </div>

        {/* Watermark */}
        <div className="absolute bottom-24 left-4 z-10">
          <span className="text-[10px] text-white/20 select-none flex items-center gap-1">
            <Shield size={9} /> VisMatch · запись запрещена
          </span>
        </div>

        {/* Controls */}
        <div className="relative z-10 mt-auto pb-5 px-4">
          <div className="flex items-center justify-center gap-3">
            <button onClick={toggleMic}
              className="w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-90"
              style={{
                background: micEnabled ? "rgba(255,255,255,0.1)" : "rgba(248,113,113,0.2)",
                border: `1px solid ${micEnabled ? "rgba(255,255,255,0.15)" : "rgba(248,113,113,0.5)"}`,
              }}>
              {micEnabled ? <Mic size={18} className="text-white" /> : <MicOff size={18} className="text-red-400" />}
            </button>

            <button onClick={onNext}
              className="flex items-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-white transition-all active:scale-95"
              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)", boxShadow: "0 0 25px rgba(217,70,239,0.4)" }}>
              <SkipForward size={18} />
              Дальше
            </button>

            <button onClick={toggleCam}
              className="w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-90"
              style={{
                background: camEnabled ? "rgba(255,255,255,0.1)" : "rgba(248,113,113,0.2)",
                border: `1px solid ${camEnabled ? "rgba(255,255,255,0.15)" : "rgba(248,113,113,0.5)"}`,
              }}>
              {camEnabled ? <Video size={18} className="text-white" /> : <VideoOff size={18} className="text-red-400" />}
            </button>
          </div>

          <div className="flex items-center justify-center gap-3 mt-3">
            <button onClick={onEnd}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-90"
              style={{ background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.35)", color: "#f87171" }}>
              <PhoneOff size={14} />
              Завершить
            </button>
          </div>
        </div>
      </div>

      {/* Chat panel */}
      <div className="flex flex-col w-full lg:w-80 lg:h-full h-56 shrink-0"
        style={{ background: "#0D0D1A", borderLeft: "1px solid rgba(255,255,255,0.06)", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="px-4 py-3 flex items-center justify-between shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          <span className="text-white text-sm font-semibold">Чат</span>
          <span className="text-gray-600 text-xs">{messages.length} сообщ.</span>
        </div>

        <div ref={chatRef} className="flex-1 overflow-y-auto p-3 space-y-2 min-h-0">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className={`flex ${msg.from === "me" ? "justify-end" : "justify-start"}`}
              >
                <div className="max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed break-words"
                  style={msg.from === "me"
                    ? { background: "linear-gradient(135deg,rgba(217,70,239,0.35),rgba(139,92,246,0.35))", border: "1px solid rgba(217,70,239,0.3)", color: "#fff" }
                    : { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", color: "#d1d5db" }
                  }>
                  {msg.text}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {messages.length === 0 && (
            <p className="text-gray-700 text-xs text-center mt-6">Напиши первым 👋</p>
          )}
        </div>

        <form onSubmit={sendChat} className="p-3 flex gap-2 shrink-0"
          style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Сообщение…"
            maxLength={500}
            className="flex-1 rounded-xl px-3 py-2 text-sm text-white placeholder:text-gray-600 outline-none"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.4)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
          <button type="submit"
            className="w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-90 shrink-0"
            style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
            <Send size={15} className="text-white" />
          </button>
        </form>
      </div>
    </div>
  );
}

// ── RulesModal ─────────────────────────────────────────────────────────────────

function RulesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.75)" }} onClick={onClose}>
      <div className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl"
        style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}
        onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 z-10"
          style={{ background: "#0D0D1A", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <span className="text-white font-semibold text-sm">Правила чат-рулетки VisMatch</span>
          <button onClick={onClose}><X size={18} className="text-gray-400" /></button>
        </div>
        <div className="p-5 space-y-5 text-sm text-gray-400 leading-relaxed">
          {RULES_SECTIONS.map((s) => (
            <div key={s.title}>
              <p className="text-white font-semibold mb-1.5">{s.title}</p>
              <p>{s.body}</p>
            </div>
          ))}
          <p className="text-gray-600 text-xs pt-2 border-t border-white/[0.05]">
            Используя чат-рулетку VisMatch, вы полностью соглашаетесь с данными Правилами.
          </p>
        </div>
      </div>
    </div>
  );
}
