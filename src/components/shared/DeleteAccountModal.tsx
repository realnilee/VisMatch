"use client";

import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, AlertTriangle, Trash2, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";

type Step = "confirm" | "type" | "final" | "deleting";

type Props = {
  open: boolean;
  onClose: () => void;
  displayName: string;
};

export function DeleteAccountModal({ open, onClose, displayName }: Props) {
  const [step, setStep] = useState<Step>("confirm");
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const REQUIRED = "УДАЛИТЬ";

  const handleClose = useCallback(() => {
    onClose();
    // Reset after animation
    setTimeout(() => {
      setStep("confirm");
      setTyped("");
      setPassword("");
      setError("");
    }, 300);
  }, [onClose]);

  const handleDelete = useCallback(async () => {
    if (typed !== REQUIRED) {
      setError(`Введите "${REQUIRED}" чтобы продолжить`);
      inputRef.current?.focus();
      return;
    }
    setError("");
    setStep("deleting");

    try {
      const res = await fetch("/api/account/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: password || undefined }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setStep("type");
        setError(data.error ?? "Ошибка при удалении аккаунта");
        return;
      }

      // Success — redirect to home
      router.push("/");
      router.refresh();
    } catch {
      setStep("type");
      setError("Нет соединения. Попробуй снова.");
    }
  }, [typed, password, router]);

  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  };

  const modalVariants = {
    hidden: { opacity: 0, scale: 0.92, y: 16 },
    visible: { opacity: 1, scale: 1, y: 0, transition: { type: "spring" as const, damping: 24, stiffness: 320 } },
    exit:   { opacity: 0, scale: 0.94, y: 8, transition: { duration: 0.18 } },
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="overlay"
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)" }}
          onClick={handleClose}
        >
          <motion.div
            key="modal"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-md rounded-3xl overflow-hidden"
            style={{ background: "#0D0D1A", border: "1px solid rgba(239,68,68,0.25)", boxShadow: "0 24px 64px rgba(0,0,0,0.7)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-5 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}>
                  <Trash2 size={15} className="text-red-400" />
                </div>
                <p className="text-white font-semibold text-sm">Удалить аккаунт</p>
              </div>
              <button
                onClick={handleClose}
                className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-white/[0.07] transition-colors"
              >
                <X size={14} className="text-gray-500" />
              </button>
            </div>

            <div className="h-px" style={{ background: "rgba(255,255,255,0.05)" }} />

            {/* Step: confirm */}
            <AnimatePresence mode="wait">
              {step === "confirm" && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.18 }}
                  className="p-5 space-y-4"
                >
                  <div className="flex gap-3 p-4 rounded-2xl"
                    style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.15)" }}>
                    <AlertTriangle size={16} className="text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-white">Это действие необратимо</p>
                      <p className="text-xs text-gray-400 leading-relaxed">
                        Все данные <span className="text-white font-medium">{displayName}</span> будут удалены навсегда:
                        фото, мэтчи, сообщения, монеты, подписка.
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-1.5">
                    {[
                      "Все фотографии профиля",
                      "История чатов и мэтчи",
                      "Монеты и подписка (без возврата)",
                      "Данные аккаунта",
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2 text-xs text-gray-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500/60 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={handleClose}
                      className="flex-1 py-2.5 rounded-xl text-sm font-medium text-gray-300 transition-colors"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                    >
                      Отмена
                    </button>
                    <button
                      onClick={() => setStep("type")}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-red-400 transition-all hover:bg-red-500/15 active:scale-95"
                      style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)" }}
                    >
                      Продолжить
                    </button>
                  </div>
                </motion.div>
              )}

              {(step === "type" || step === "deleting") && (
                <motion.div
                  key="type"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.18 }}
                  className="p-5 space-y-4"
                >
                  <div className="space-y-1.5">
                    <p className="text-sm text-gray-300">
                      Чтобы подтвердить удаление, введите{" "}
                      <span className="font-bold text-red-400 font-mono">{REQUIRED}</span>
                    </p>
                  </div>

                  <div className="space-y-2">
                    <input
                      ref={inputRef}
                      value={typed}
                      onChange={(e) => { setTyped(e.target.value); setError(""); }}
                      placeholder={REQUIRED}
                      autoComplete="off"
                      autoFocus
                      className="w-full rounded-xl px-4 py-3 text-sm font-mono font-bold text-white placeholder:text-gray-700 outline-none transition-colors"
                      style={{
                        background: "rgba(255,255,255,0.05)",
                        border: error ? "1px solid rgba(239,68,68,0.6)" : typed === REQUIRED ? "1px solid rgba(74,222,128,0.5)" : "1px solid rgba(255,255,255,0.08)",
                      }}
                      onFocus={(e) => !error && (e.target.style.borderColor = "rgba(239,68,68,0.4)")}
                      onBlur={(e) => !error && typed !== REQUIRED && (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                    />

                    {/* Optional password field */}
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Пароль (необязательно)"
                        autoComplete="current-password"
                        className="w-full rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder:text-gray-700 outline-none transition-colors"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                        onFocus={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.2)")}
                        onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400 transition-colors"
                      >
                        {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>

                    <AnimatePresence>
                      {error && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="text-xs text-red-400"
                        >
                          {error}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => { setStep("confirm"); setTyped(""); setError(""); }}
                      disabled={step === "deleting"}
                      className="flex-1 py-2.5 rounded-xl text-sm font-medium text-gray-400 transition-colors disabled:opacity-40"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                    >
                      Назад
                    </button>
                    <motion.button
                      onClick={handleDelete}
                      disabled={typed !== REQUIRED || step === "deleting"}
                      whileTap={typed === REQUIRED ? { scale: 0.95 } : {}}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-30"
                      style={{ background: "linear-gradient(135deg, #ef4444, #dc2626)" }}
                    >
                      {step === "deleting" ? (
                        <span className="flex items-center justify-center gap-2">
                          <motion.span
                            animate={{ rotate: 360 }}
                            transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                            className="inline-block w-4 h-4 rounded-full border-2 border-white/30 border-t-white"
                          />
                          Удаляем...
                        </span>
                      ) : (
                        "Удалить навсегда"
                      )}
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
