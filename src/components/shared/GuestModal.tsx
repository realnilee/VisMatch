"use client";

import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { X, Heart, Sparkles, UserPlus } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Reason text shown under the title */
  reason?: string;
};

const PERKS = [
  "Ставь лайки и получай мэтчи",
  "Суперлайки для особенных",
  "Видео-рулетка 18+",
  "Реальный чат без ограничений",
];

export function GuestModal({ open, onClose, reason }: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="guest-backdrop"
            className="fixed inset-0 z-[80]"
            style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            key="guest-modal"
            className="fixed inset-0 z-[81] flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 10 }}
              transition={{ type: "spring", damping: 22, stiffness: 300 }}
              className="relative w-full max-w-sm rounded-3xl overflow-hidden"
              style={{
                background: "linear-gradient(180deg, rgba(217,70,239,0.10) 0%, rgba(13,13,26,0.98) 100%)",
                border: "1px solid rgba(217,70,239,0.35)",
                boxShadow: "0 0 80px rgba(217,70,239,0.20), 0 24px 64px rgba(0,0,0,0.7)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Glow top */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 pointer-events-none"
                style={{ background: "radial-gradient(ellipse, rgba(217,70,239,0.25) 0%, transparent 70%)", filter: "blur(20px)" }} />

              {/* Close */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-colors hover:bg-white/10"
              >
                <X size={16} className="text-gray-400" />
              </button>

              <div className="relative px-7 pt-8 pb-7 flex flex-col items-center text-center gap-5">
                {/* Icon */}
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                  className="w-16 h-16 rounded-2xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, #D946EF, #8B5CF6)" }}
                >
                  <Heart size={28} className="text-white" fill="white" />
                </motion.div>

                {/* Text */}
                <div>
                  <p className="text-fuchsia-400 text-xs font-bold uppercase tracking-[0.18em] mb-2">
                    Только для участников
                  </p>
                  <h2 className="text-white text-xl font-bold leading-snug">
                    {reason ?? "Создай аккаунт и начни знакомиться"}
                  </h2>
                  <p className="text-gray-500 text-sm mt-2 leading-relaxed">
                    Это бесплатно и займёт меньше минуты
                  </p>
                </div>

                {/* Perks */}
                <ul className="w-full space-y-2">
                  {PERKS.map((p) => (
                    <li key={p} className="flex items-center gap-2.5 text-sm text-gray-300">
                      <Sparkles size={13} className="text-fuchsia-400 shrink-0" />
                      {p}
                    </li>
                  ))}
                </ul>

                {/* CTA buttons */}
                <div className="w-full flex flex-col gap-2.5 mt-1">
                  <Link
                    href="/register"
                    className="vm-gradient-btn w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2"
                    onClick={onClose}
                  >
                    <UserPlus size={16} />
                    Зарегистрироваться
                  </Link>
                  <Link
                    href="/login"
                    className="w-full py-3 rounded-2xl text-gray-400 text-sm font-medium text-center transition-colors hover:text-white"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                    onClick={onClose}
                  >
                    Уже есть аккаунт
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
