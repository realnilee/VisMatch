"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { Mail, ArrowRight, Loader2, CheckCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { TurnstileWidget } from "@/components/shared/Turnstile";

const spring = { type: "spring" as const, stiffness: 280, damping: 26 };
const INPUT_STYLE = {
  background: "rgba(255,255,255,0.05)",
  border:     "1px solid rgba(255,255,255,0.08)",
};

export default function ForgotPasswordPage() {
  const [email,          setEmail]          = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loading,        setLoading]        = useState(false);
  const [sent,           setSent]           = useState(false);
  const [error,          setError]          = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email, turnstileToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? "Ошибка. Попробуйте позже."); return; }
      setSent(true);
    } catch {
      setError("Ошибка сети. Проверьте соединение.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={spring}
      className="vm-card rounded-3xl p-8 w-full"
      style={{ background: "rgba(19,19,31,0.95)" }}
    >
      {sent ? (
          <div className="text-center">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5"
              style={{ background: "rgba(74,222,128,0.12)" }}>
              <CheckCircle size={28} className="text-green-400" />
            </div>
            <h1 className="text-xl font-bold text-white mb-2">Письмо отправлено</h1>
            <p className="text-sm text-gray-400 mb-6">
              Если аккаунт с адресом <strong className="text-white">{email}</strong> существует —
              на него отправлена ссылка для сброса пароля. Ссылка действительна 1 час.
            </p>
            <Link href="/login"
              className="flex items-center justify-center gap-2 text-sm text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
              <ArrowLeft size={14} /> Вернуться к входу
            </Link>
          </div>
        ) : (
          <>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
              style={{ background: "rgba(217,70,239,0.15)" }}>
              <Mail size={22} className="text-fuchsia-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">Забыли пароль?</h1>
            <p className="text-sm text-gray-500 mb-7">
              Введите email — пришлём ссылку для сброса пароля.
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1.5">Email</label>
                <input
                  type="email" required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none"
                  style={INPUT_STYLE}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
                  onBlur={(e)  => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                />
              </div>

              <TurnstileWidget onSuccess={setTurnstileToken} onExpire={() => setTurnstileToken("")} />

              {error && <p className="text-red-400 text-xs text-center">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="vm-gradient-btn flex items-center justify-center gap-2 text-white font-semibold py-3.5 rounded-xl text-sm"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <><ArrowRight size={15} /> Отправить ссылку</>}
              </button>
            </form>

            <Link href="/login"
              className="flex items-center justify-center gap-1.5 mt-5 text-sm text-gray-500 hover:text-gray-300 transition-colors">
              <ArrowLeft size={13} /> Вернуться к входу
            </Link>
          </>
        )}
    </motion.div>
  );
}
