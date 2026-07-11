"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Flag, X, Loader2 } from "lucide-react";

const REASONS: { value: string; label: string }[] = [
  { value: "fake_profile",        label: "Фейковый профиль" },
  { value: "underage",            label: "Несовершеннолетний" },
  { value: "spam",                label: "Спам" },
  { value: "harassment",          label: "Оскорбления / угрозы" },
  { value: "scam",                label: "Мошенничество" },
  { value: "inappropriate_photo", label: "Неприемлемые фото" },
  { value: "other",               label: "Другое" },
];

type Props = {
  targetUserId: string;
  targetName: string;
  onClose: () => void;
};

export function ReportModal({ targetUserId, targetName, onClose }: Props) {
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit() {
    if (!reason) { setError("Выберите причину жалобы"); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, reason, comment: comment.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Ошибка. Попробуйте позже.");
        return;
      }
      setDone(true);
    } catch {
      setError("Ошибка сети. Попробуйте позже.");
    } finally {
      setLoading(false);
    }
  }

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center p-4"
      style={{ zIndex: 300, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl p-6"
        style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {done ? (
          <div className="text-center py-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.3)" }}>
              <Flag size={22} className="text-fuchsia-400" />
            </div>
            <h3 className="text-white font-bold text-lg mb-2">Жалоба отправлена</h3>
            <p className="text-gray-400 text-sm mb-5">
              Мы рассмотрим её в ближайшее время. Спасибо, что помогаете сделать сервис безопаснее.
            </p>
            <button
              onClick={onClose}
              className="w-full py-2.5 rounded-xl text-sm font-medium text-white transition-all hover:brightness-110 active:scale-95"
              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
            >
              Закрыть
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Flag size={16} className="text-fuchsia-400" />
                <h3 className="text-white font-bold">Пожаловаться</h3>
              </div>
              <button onClick={onClose} className="text-gray-600 hover:text-gray-400 transition-colors">
                <X size={18} />
              </button>
            </div>

            <p className="text-gray-400 text-sm mb-4">
              Жалоба на <span className="text-white font-medium">{targetName}</span>
            </p>

            {/* Reason chips */}
            <div className="flex flex-wrap gap-2 mb-4">
              {REASONS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => setReason(r.value)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium transition-all"
                  style={
                    reason === r.value
                      ? { background: "linear-gradient(135deg,rgba(217,70,239,0.35),rgba(139,92,246,0.35))", border: "1px solid rgba(217,70,239,0.5)", color: "#f0abfc" }
                      : { background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#9ca3af" }
                  }
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Optional comment */}
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              placeholder="Дополнительные подробности (необязательно)"
              rows={3}
              className="w-full rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-gray-600 resize-none mb-4"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                outline: "none",
              }}
            />

            {error && (
              <p className="text-red-400 text-xs mb-3">{error}</p>
            )}

            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="vm-btn-ghost flex-1 py-2.5 rounded-xl text-sm"
              >
                Отмена
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || !reason}
                className="flex-1 py-2.5 rounded-xl text-sm text-white font-medium transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
              >
                {loading && <Loader2 size={13} className="animate-spin" />}
                Отправить
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
