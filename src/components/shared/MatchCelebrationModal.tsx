"use client";

import { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { Sparkles, Heart } from "lucide-react";
import type { MatchCelebrationData } from "@/contexts/MatchCelebrationContext";

// ── VisMatch Logo SVG ─────────────────────────────────────────────────────────
function VisMatchLogo({ size = 80, glowColor }: { size?: number; glowColor?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none"
      style={glowColor ? { filter: `drop-shadow(0 0 18px ${glowColor})` } : undefined}>
      <path
        d="M24 37.8C23.2 37.2 9 27.2 9 18.8C9 13.6 13.2 9.5 18.2 9.5C21.3 9.5 24 11.2 24 13.2C24 11.2 26.7 9.5 29.8 9.5C34.8 9.5 39 13.6 39 18.8C39 27.2 24.8 37.2 24 37.8Z"
        fill="url(#vmG)" />
      {/* Keyhole body */}
      <circle cx="24" cy="20.5" r="3.6" fill="#0A0A14" />
      {/* Keyhole slot */}
      <path d="M21.9 23.5L22.8 30.5H25.2L26.1 23.5H21.9Z" fill="#0A0A14" />
      <defs>
        <linearGradient id="vmG" x1="9" y1="9.5" x2="39" y2="37.8" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F472B6" />
          <stop offset="0.45" stopColor="#D946EF" />
          <stop offset="1" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Clipped half of logo for the split animation
function LogoHalf({ side, size }: { side: "left" | "right"; size: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{
      clipPath: side === "left"
        ? "polygon(0 0, 50% 0, 50% 100%, 0 100%)"
        : "polygon(50% 0, 100% 0, 100% 100%, 50% 100%)",
    }}>
      <VisMatchLogo size={size} />
    </div>
  );
}

// Custom key SVG that looks like it inserts into the keyhole
function KeySVG({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      style={{ filter: "drop-shadow(0 0 8px #facc15)" }}>
      <circle cx="7.5" cy="8" r="4.5" stroke="#fde047" strokeWidth="1.8" />
      <circle cx="7.5" cy="8" r="1.8" fill="#fde047" />
      <rect x="11" y="7.1" width="9" height="1.8" rx="0.9" fill="#fde047" />
      <rect x="17" y="8.9" width="1.8" height="2.5" rx="0.9" fill="#fde047" />
      <rect x="14" y="8.9" width="1.8" height="2" rx="0.9" fill="#fde047" />
    </svg>
  );
}

// ── Phases ────────────────────────────────────────────────────────────────────
type Phase = "logo" | "key-approach" | "key-insert" | "unlock" | "split" | "complete";

type Props = { data: MatchCelebrationData; onClose: () => void };

function CelebrationContent({ data, onClose }: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("logo");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const pref = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (pref) { setPhase("complete"); return; }

    const add = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
    add(() => setPhase("key-approach"), 700);
    add(() => setPhase("key-insert"),   1350);
    add(() => setPhase("unlock"),       1850);
    add(() => setPhase("split"),        2250);
    add(() => setPhase("complete"),     3000);

    return () => { timers.current.forEach(clearTimeout); timers.current = []; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const logoSize = 96;
  const isUnlock   = phase === "unlock";
  const isSplit    = phase === "split";
  const isComplete = phase === "complete";
  const showLogo   = phase === "logo" || phase === "key-approach" || phase === "key-insert" || isUnlock;
  const showKey    = phase === "key-approach" || phase === "key-insert";

  return (
    <motion.div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ zIndex: 9999, background: "rgba(0,0,0,0.93)", backdropFilter: "blur(18px)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.85, opacity: 0 }}
        transition={{ type: "spring", damping: 20, stiffness: 260 }}
        className="w-full max-w-xs rounded-3xl flex flex-col items-center text-center relative overflow-hidden"
        style={{
          background: "linear-gradient(180deg,rgba(217,70,239,0.18) 0%,rgba(10,10,20,0.99) 50%)",
          border: "1px solid rgba(217,70,239,0.4)",
          boxShadow: "0 0 100px rgba(217,70,239,0.3)",
          padding: "2rem 1.5rem 1.5rem",
        }}
        onClick={e => e.stopPropagation()}
      >

        {/* ── Animation stage ── */}
        <div
          className="relative flex items-center justify-center mb-4"
          style={{ width: logoSize + 40, height: logoSize + 48 }}
        >

          {/* Logo (locked heart) */}
          <AnimatePresence>
            {showLogo && (
              <motion.div
                key="logo"
                className="absolute"
                style={{ width: logoSize, height: logoSize, top: 0, left: 20 }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{
                  scale: isUnlock ? [1, 1.1, 1] : 1,
                  opacity: 1,
                }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={isUnlock
                  ? { type: "tween", duration: 0.35, ease: [0.33, 1, 0.68, 1] }
                  : { type: "spring", damping: 16, stiffness: 260 }}
              >
                <VisMatchLogo size={logoSize} glowColor={isUnlock ? "#22c55e" : undefined} />

                {/* Green glow ring on unlock */}
                {isUnlock && (
                  <motion.div
                    className="absolute inset-0 rounded-full pointer-events-none"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: [0, 0.9, 0], scale: [0.5, 1.6, 2.2] }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                    style={{ background: "radial-gradient(circle, rgba(34,197,94,0.6) 0%, rgba(250,204,21,0.3) 40%, transparent 70%)" }}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Key animating toward and into keyhole */}
          <AnimatePresence>
            {showKey && (
              <motion.div
                key="key"
                className="absolute"
                // Start: bottom-right corner, angled 135°
                initial={{ x: logoSize * 0.8, y: logoSize * 0.8, rotate: 135, opacity: 0, scale: 0.5 }}
                animate={phase === "key-insert"
                  // Insert: move to keyhole center (logo center is at x=logoSize/2, y=logoSize*0.42)
                  // Container offset: logo top-left is at (20, 0), keyhole at (20 + logoSize/2, logoSize*0.42)
                  // Key pivot is at its center, so offset from bottom-right anchor
                  ? { x: 10, y: 22, rotate: 0, opacity: 1, scale: 0.85 }
                  // Approach: hovering bottom-right, pointing toward lock
                  : { x: logoSize * 0.6, y: logoSize * 0.55, rotate: 130, opacity: 1, scale: 1 }
                }
                exit={{ opacity: 0, scale: 0, transition: { duration: 0.2 } }}
                transition={phase === "key-insert"
                  ? { type: "spring", damping: 22, stiffness: 320 }
                  : { type: "spring", damping: 18, stiffness: 200 }
                }
              >
                <KeySVG size={34} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Split: two halves fly apart */}
          <AnimatePresence>
            {(isSplit || isComplete) && (
              <>
                <motion.div
                  key="half-left"
                  className="absolute"
                  style={{ width: logoSize, height: logoSize, top: 0, left: 20 }}
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: -50, y: -15, opacity: 0, rotate: -8 }}
                  transition={{ type: "spring", damping: 12, stiffness: 180 }}
                >
                  <LogoHalf side="left" size={logoSize} />
                </motion.div>
                <motion.div
                  key="half-right"
                  className="absolute"
                  style={{ width: logoSize, height: logoSize, top: 0, left: 20 }}
                  initial={{ x: 0, y: 0, opacity: 1 }}
                  animate={{ x: 50, y: -15, opacity: 0, rotate: 8 }}
                  transition={{ type: "spring", damping: 12, stiffness: 180 }}
                >
                  <LogoHalf side="right" size={logoSize} />
                </motion.div>

                {/* White crack light */}
                <motion.div
                  className="absolute pointer-events-none"
                  style={{ width: 3, height: logoSize, top: 0, left: 20 + logoSize / 2 - 1.5,
                    background: "linear-gradient(to bottom, transparent 5%, #fff 30%, #f0abfc 70%, transparent 95%)" }}
                  initial={{ opacity: 0, scaleY: 0 }}
                  animate={{ opacity: [0, 1, 0], scaleY: 1 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                />

                {/* Particle burst */}
                {[...Array(8)].map((_, i) => (
                  <motion.div key={i}
                    className="absolute pointer-events-none rounded-full"
                    style={{ width: 4, height: 4, top: logoSize / 2, left: 20 + logoSize / 2,
                      background: i % 2 === 0 ? "#D946EF" : i % 3 === 0 ? "#facc15" : "#8B5CF6" }}
                    initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                    animate={{
                      opacity: [0, 1, 0], scale: [0, 1.8, 0],
                      x: Math.cos((i / 8) * Math.PI * 2) * 52,
                      y: Math.sin((i / 8) * Math.PI * 2) * 40,
                    }}
                    transition={{ duration: 0.75, delay: i * 0.04 }}
                  />
                ))}
              </>
            )}
          </AnimatePresence>

          {/* Complete: two heart logos */}
          <AnimatePresence>
            {isComplete && (
              <>
                <motion.div key="hl"
                  className="absolute" style={{ top: 4 }}
                  initial={{ x: 0, y: 10, opacity: 0, scale: 0.4 }}
                  animate={{ x: -30, y: 0, opacity: 1, scale: 1 }}
                  transition={{ type: "spring", damping: 16, stiffness: 300, delay: 0.08 }}
                >
                  <VisMatchLogo size={52} glowColor="#D946EF" />
                </motion.div>
                <motion.div key="hr"
                  className="absolute" style={{ top: 4 }}
                  initial={{ x: 0, y: 10, opacity: 0, scale: 0.4 }}
                  animate={{ x: 30, y: 0, opacity: 1, scale: 1 }}
                  transition={{ type: "spring", damping: 16, stiffness: 300, delay: 0.14 }}
                >
                  <VisMatchLogo size={52} glowColor="#8B5CF6" />
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* ── Title ── */}
        <AnimatePresence>
          {isComplete && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-5 space-y-1"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-fuchsia-400 flex items-center justify-center gap-1">
                <Sparkles size={10} fill="currentColor" /> Это мэтч! <Sparkles size={10} fill="currentColor" />
              </p>
              <h3 className="text-white text-[22px] font-bold leading-tight">
                Вы и{" "}
                <span style={{ background: "linear-gradient(90deg,#F472B6,#8B5CF6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  {data.partner.displayName}
                </span>
              </h3>
              <p className="text-gray-400 text-sm">понравились друг другу</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Photos ── */}
        <AnimatePresence>
          {isComplete && (
            <motion.div className="flex items-center gap-4 mb-6"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
              <motion.div
                initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
                transition={{ type: "spring", damping: 18, stiffness: 260, delay: 0.3 }}
                className="w-16 h-16 rounded-full overflow-hidden shrink-0"
                style={{ border: "2px solid rgba(217,70,239,0.6)", boxShadow: "0 0 16px rgba(217,70,239,0.4)" }}
              >
                {data.myAvatarUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={data.myAvatarUrl} alt="Вы" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center"
                      style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.4),rgba(139,92,246,0.4))" }}>
                      <Heart size={22} className="text-fuchsia-400" fill="currentColor" />
                    </div>}
              </motion.div>

              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.4 }}>
                <Heart size={20} className="text-fuchsia-500" fill="currentColor"
                  style={{ filter: "drop-shadow(0 0 6px #D946EF)" }} />
              </motion.div>

              <motion.div
                initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
                transition={{ type: "spring", damping: 18, stiffness: 260, delay: 0.3 }}
                className="w-16 h-16 rounded-full overflow-hidden shrink-0"
                style={{ border: "2px solid rgba(217,70,239,0.6)", boxShadow: "0 0 16px rgba(217,70,239,0.4)" }}
              >
                {data.partner.avatarUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={data.partner.avatarUrl} alt={data.partner.displayName} className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center"
                      style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.4),rgba(139,92,246,0.4))" }}>
                      <Heart size={22} className="text-fuchsia-400" fill="currentColor" />
                    </div>}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Buttons ── */}
        <AnimatePresence>
          {isComplete && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="w-full flex flex-col gap-2"
            >
              <button
                onClick={() => { onClose(); router.push(`/matches/${data.matchId}`); }}
                className="w-full py-3.5 rounded-2xl text-white font-bold text-sm transition-all active:scale-[0.97]"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)", boxShadow: "0 4px 20px rgba(217,70,239,0.4)" }}
              >
                💬 Написать сообщение
              </button>
              <button
                onClick={onClose}
                className="text-gray-500 text-xs hover:text-gray-300 transition-colors py-1.5"
              >
                ❤️ Продолжить просмотр
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

// ── Portal wrapper — renders on document.body, bypasses all stacking contexts ─
export function MatchCelebrationModal({ data, onClose }: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;
  return createPortal(<CelebrationContent data={data} onClose={onClose} />, document.body);
}
