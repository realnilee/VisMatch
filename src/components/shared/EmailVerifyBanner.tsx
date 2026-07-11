"use client";

import { useState } from "react";
import { Mail, X, Loader2, CheckCircle, ArrowRight } from "lucide-react";

const INPUT_STYLE = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.08)",
};

interface Props {
  email: string;
}

export function EmailVerifyBanner({ email: initialEmail }: Props) {
  const [dismissed,  setDismissed]  = useState(false);
  const [showModal,  setShowModal]  = useState(false);
  const [editEmail,  setEditEmail]  = useState(initialEmail);
  const [loading,    setLoading]    = useState(false);
  const [sent,       setSent]       = useState(false);
  const [sentTo,     setSentTo]     = useState("");
  const [error,      setError]      = useState<string | null>(null);

  if (dismissed) return null;

  function openModal() {
    setEditEmail(initialEmail);
    setError(null);
    setShowModal(true);
  }

  async function handleSend() {
    setLoading(true);
    setError(null);
    try {
      const body: Record<string, string> = {};
      if (editEmail && editEmail !== initialEmail) body.email = editEmail;

      const res = await fetch("/api/auth/resend-verification", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? "Ошибка. Попробуйте позже."); return; }

      setSentTo(editEmail || initialEmail);
      setShowModal(false);
      setSent(true);
    } catch {
      setError("Ошибка сети.");
    } finally {
      setLoading(false);
    }
  }

  const emailChanged = editEmail && editEmail !== initialEmail;

  return (
    <>
      {/* Strip */}
      <div
        className="relative z-20 flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
        style={{
          background:   "linear-gradient(90deg,rgba(217,70,239,0.14),rgba(139,92,246,0.10))",
          borderBottom: "1px solid rgba(217,70,239,0.18)",
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Mail size={14} className="text-fuchsia-400 shrink-0" />
          {sent ? (
            <span className="text-green-400 flex items-center gap-1.5 text-xs">
              <CheckCircle size={12} />
              Письмо отправлено на {sentTo} — проверьте входящие
            </span>
          ) : (
            <span className="text-xs text-gray-300">
              Подтвердите email, чтобы защитить аккаунт.{" "}
              <button
                onClick={openModal}
                className="text-fuchsia-400 hover:text-fuchsia-300 transition-colors underline underline-offset-2"
              >
                Отправить письмо
              </button>
            </span>
          )}
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-gray-600 hover:text-gray-300 transition-colors shrink-0"
          aria-label="Закрыть"
        >
          <X size={14} />
        </button>
      </div>

      {/* Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.65)", backdropFilter: "blur(10px)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div
            className="w-full max-w-sm rounded-3xl p-6"
            style={{ background: "#13131F", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: "rgba(217,70,239,0.15)" }}
                >
                  <Mail size={17} className="text-fuchsia-400" />
                </div>
                <h2 className="font-semibold text-white text-base">Подтверждение email</h2>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-500 hover:text-gray-300 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-sm text-gray-400 mb-4 leading-relaxed">
              Письмо со ссылкой подтверждения будет отправлено на этот адрес. Если вы указали неверную почту — исправьте её ниже.
            </p>

            {/* Email input */}
            <div className="mb-5">
              <label className="block text-xs text-gray-500 mb-1.5">Email</label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full rounded-xl px-4 py-3 text-sm text-white outline-none transition-colors"
                style={{
                  ...INPUT_STYLE,
                  ...(emailChanged ? { border: "1px solid rgba(217,70,239,0.5)" } : {}),
                }}
                onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
                onBlur={(e) => {
                  if (!emailChanged) e.target.style.borderColor = "rgba(255,255,255,0.08)";
                }}
              />
              {emailChanged && (
                <p className="text-xs text-fuchsia-400 mt-1.5">
                  Email в аккаунте будет обновлён
                </p>
              )}
            </div>

            {error && <p className="text-red-400 text-xs mb-4 text-center">{error}</p>}

            <button
              onClick={handleSend}
              disabled={loading || !editEmail}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-semibold text-sm transition-opacity disabled:opacity-50"
              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
            >
              {loading
                ? <Loader2 size={16} className="animate-spin" />
                : <><ArrowRight size={15} /> Отправить письмо</>}
            </button>

            <button
              onClick={() => setShowModal(false)}
              className="w-full mt-3 py-2 text-sm text-gray-500 hover:text-gray-300 transition-colors"
            >
              Отмена
            </button>
          </div>
        </div>
      )}
    </>
  );
}
