"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, Coins, ChevronRight, Send, Loader2, Check } from "lucide-react";
import { sendGift } from "@/server/actions/gifts";
import type { GiftCatalogItem } from "@/server/actions/gifts";
import { useRouter } from "next/navigation";

type Props = {
  open: boolean;
  onClose: () => void;
  receiverId: string;
  receiverName: string;
  matchId?: string;
  currentBalance: number;
  gifts: GiftCatalogItem[];
  onBalanceChange?: (newBalance: number) => void;
};

type Step = "pick" | "message" | "sent";

export function GiftPicker({
  open, onClose, receiverId, receiverName, matchId,
  currentBalance, gifts, onBalanceChange,
}: Props) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState<Step>("pick");
  const [selected, setSelected] = useState<GiftCatalogItem | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [balance, setBalance] = useState(currentBalance);
  const [flyPos, setFlyPos] = useState<{ x: number; y: number } | null>(null);
  const sendBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { setBalance(currentBalance); }, [currentBalance]);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setTimeout(() => {
        setStep("pick");
        setSelected(null);
        setMessage("");
        setSending(false);
        setFlyPos(null);
      }, 300);
    }
  }, [open]);

  const canAfford = selected ? balance >= selected.price : false;

  const handleSelectGift = (gift: GiftCatalogItem) => {
    setSelected(gift);
    setStep("message");
  };

  const handleSend = async () => {
    if (!selected || !canAfford || sending) return;

    // Fly animation origin
    if (sendBtnRef.current) {
      const rect = sendBtnRef.current.getBoundingClientRect();
      setFlyPos({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    }

    setSending(true);
    try {
      const result = await sendGift({
        receiverId,
        giftId: selected.id,
        message: message.trim() || undefined,
        matchId,
      });

      if (result.error) {
        setSending(false);
        setFlyPos(null);
        setSendError(result.error);
        return;
      }

      const newBal = result.newBalance ?? balance - selected.price;
      setBalance(newBal);
      onBalanceChange?.(newBal);
      setStep("sent");
    } catch {
      setSending(false);
      setFlyPos(null);
      setSendError("Ошибка сети. Попробуйте позже.");
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0"
            style={{ zIndex: 9995, background: "rgba(0,0,0,0.72)", backdropFilter: "blur(10px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Flying gift animation */}
          <AnimatePresence>
            {flyPos && selected && (
              <motion.div
                key="fly"
                initial={{ x: flyPos.x, y: flyPos.y, scale: 1, opacity: 1 }}
                animate={{ x: flyPos.x, y: flyPos.y - 180, scale: 2.5, opacity: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{ position: "fixed", zIndex: 9999, pointerEvents: "none", transform: "translate(-50%,-50%)" }}
              >
                {selected.imageUrl
                  ? <img src={selected.imageUrl} alt={selected.name} style={{ width: 48, height: 48, objectFit: "contain" }} />
                  : <span style={{ fontSize: 32 }}>{selected.emoji}</span>
                }
              </motion.div>
            )}
          </AnimatePresence>

          {/* Modal */}
          <motion.div
            className="fixed inset-0 flex items-end sm:items-center justify-center p-3 sm:p-6"
            style={{ zIndex: 9996 }}
            onClick={onClose}
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.96 }}
              transition={{ type: "spring", damping: 26, stiffness: 320 }}
              className="w-full max-w-lg rounded-3xl overflow-hidden"
              style={{
                background: "rgba(10,10,20,0.98)",
                border: "1px solid rgba(217,70,239,0.22)",
                boxShadow: "0 0 60px rgba(217,70,239,0.15), 0 24px 60px rgba(0,0,0,0.8)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    {step === "sent" ? "Подарок отправлен!" : step === "message" ? selected?.name : `Подарок для ${receiverName}`}
                  </h2>
                  {step === "pick" && (
                    <div className="flex items-center gap-1.5 mt-1">
                      <Coins size={13} className="text-fuchsia-400" />
                      <span className="text-sm text-gray-400">{balance.toLocaleString("ru-RU")} монет</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={onClose}
                  className="w-8 h-8 flex items-center justify-center rounded-full"
                  style={{ background: "rgba(255,255,255,0.06)" }}
                >
                  <X size={14} className="text-gray-400" />
                </button>
              </div>

              {/* Step: Pick */}
              {step === "pick" && (
                <div className="px-5 pb-6">
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}
                    className="sm:!grid-cols-5">
                    {gifts.map((gift) => {
                      const affordable = balance >= gift.price;
                      return (
                        <motion.button
                          key={gift.id}
                          whileHover={{ scale: affordable ? 1.05 : 1 }}
                          whileTap={{ scale: affordable ? 0.93 : 1 }}
                          onClick={() => affordable && handleSelectGift(gift)}
                          className="flex flex-col items-center gap-1.5 py-3 px-1 rounded-2xl transition-colors"
                          style={{
                            background: affordable ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.02)",
                            border: "1px solid rgba(255,255,255,0.08)",
                            opacity: affordable ? 1 : 0.4,
                            cursor: affordable ? "pointer" : "not-allowed",
                          }}
                        >
                          {gift.imageUrl
                            ? <img src={gift.imageUrl} alt={gift.name} style={{ width: 48, height: 48, objectFit: "contain" }} />
                            : <span className="text-3xl leading-none">{gift.emoji}</span>
                          }
                          <span className="text-[10px] text-gray-400 text-center leading-tight line-clamp-2 w-full">{gift.name}</span>
                          <span className="text-[10px] font-bold text-fuchsia-400">{gift.price} 🪙</span>
                        </motion.button>
                      );
                    })}
                  </div>

                  {balance < Math.min(...gifts.map((g) => g.price)) && (
                    <div className="mt-4 text-center">
                      <p className="text-sm text-gray-500 mb-2">Недостаточно монет</p>
                      <button
                        onClick={() => { onClose(); router.push("/shop"); }}
                        className="text-sm text-fuchsia-400 flex items-center gap-1 mx-auto"
                      >
                        Пополнить баланс <ChevronRight size={13} />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Step: Message */}
              {step === "message" && selected && (
                <div className="px-6 pb-6 space-y-4">
                  {/* Selected gift preview */}
                  <div
                    className="flex items-center gap-4 p-4 rounded-2xl"
                    style={{ background: "rgba(217,70,239,0.08)", border: "1px solid rgba(217,70,239,0.18)" }}
                  >
                    {selected.imageUrl
                      ? <img src={selected.imageUrl} alt={selected.name} className="w-16 h-16 object-contain shrink-0" />
                      : <span className="text-5xl shrink-0">{selected.emoji}</span>
                    }
                    <div>
                      <p className="text-white font-bold text-base">{selected.name}</p>
                      <p className="text-fuchsia-400 text-sm mt-0.5">{selected.price} 🪙</p>
                    </div>
                  </div>

                  {/* Optional message */}
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Добавить подпись (необязательно)</p>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value.slice(0, 120))}
                      placeholder={`Сообщение для ${receiverName}...`}
                      rows={3}
                      className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none resize-none"
                      style={{
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.08)",
                      }}
                      onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.4)")}
                      onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                    />
                    <p className="text-right text-xs text-gray-700 mt-1">{message.length}/120</p>
                  </div>

                  {/* Actions */}
                  {sendError && (
                    <p className="text-red-400 text-xs text-center">{sendError}</p>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={() => { setStep("pick"); setMessage(""); setSendError(null); }}
                      className="flex-1 py-3 rounded-xl text-sm text-gray-400 transition-colors"
                      style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.07)" }}
                    >
                      Назад
                    </button>
                    <button
                      ref={sendBtnRef}
                      onClick={handleSend}
                      disabled={sending}
                      className="flex-1 py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-60"
                      style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                    >
                      {sending
                        ? <Loader2 size={15} className="animate-spin" />
                        : <><Send size={14} /> Отправить</>
                      }
                    </button>
                  </div>
                </div>
              )}

              {/* Step: Sent confirmation */}
              {step === "sent" && selected && (
                <div className="px-6 pb-8 flex flex-col items-center text-center gap-5">
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", damping: 18, stiffness: 280 }}
                  >
                    {selected.imageUrl
                      ? <img src={selected.imageUrl} alt={selected.name} className="w-28 h-28 object-contain" />
                      : <span className="text-7xl">{selected.emoji}</span>
                    }
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 }}
                  >
                    <p className="text-white font-bold text-base">
                      «{selected.name}» отправлен {receiverName}
                    </p>
                    <div className="flex items-center justify-center gap-1.5 mt-2">
                      <Coins size={14} className="text-fuchsia-400" />
                      <p className="text-gray-400 text-sm">Остаток: {balance.toLocaleString("ru-RU")} монет</p>
                    </div>
                  </motion.div>
                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.25 }}
                    onClick={onClose}
                    className="w-full py-3.5 rounded-2xl text-white font-semibold text-sm flex items-center justify-center gap-2"
                    style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                  >
                    <Check size={15} /> Готово
                  </motion.button>
                </div>
              )}
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
