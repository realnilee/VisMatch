"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Video, Shield, ChevronRight } from "lucide-react";
import { GuestModal } from "@/components/shared/GuestModal";

export function GuestRouletteLobby() {
  const [modalOpen, setModalOpen] = useState(false);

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
              <div
                className="w-24 h-24 rounded-3xl flex items-center justify-center"
                style={{
                  background: "linear-gradient(135deg, rgba(217,70,239,0.2), rgba(139,92,246,0.2))",
                  border: "1px solid rgba(217,70,239,0.35)",
                }}
              >
                <Video size={40} className="text-fuchsia-400" />
              </div>
              <div
                className="absolute inset-0 rounded-3xl animate-ping opacity-20"
                style={{ background: "rgba(217,70,239,0.3)", animationDuration: "2s" }}
              />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Видео-рулетка</h1>
            <p className="text-gray-400 text-sm leading-relaxed">
              Знакомься с новыми людьми прямо сейчас.<br />
              Живое общение — каждый следующий может стать особенным.
            </p>
          </motion.div>

          <div
            className="flex items-start gap-2 px-3 py-2.5 rounded-xl mb-5 text-xs text-gray-500"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
          >
            <Shield size={13} className="text-fuchsia-500 mt-0.5 shrink-0" />
            Запись видео-звонков запрещена. Нарушители блокируются навсегда.
          </div>

          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            onClick={() => setModalOpen(true)}
            className="vm-gradient-btn w-full py-4 rounded-2xl text-white font-bold text-base flex items-center justify-center gap-2.5"
          >
            <Video size={20} />
            Начать
            <ChevronRight size={18} />
          </motion.button>

          <p className="text-center text-xs text-gray-600 mt-3">
            Только для зарегистрированных пользователей 18+
          </p>
        </div>
      </div>

      <GuestModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        reason="Зарегистрируйтесь, чтобы начать видео-рулетку"
      />
    </>
  );
}
