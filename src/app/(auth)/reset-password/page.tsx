"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Lock, Eye, EyeOff, ArrowRight, Loader2, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";

const spring = { type: "spring" as const, stiffness: 280, damping: 26 };
const INPUT_STYLE = {
  background: "rgba(255,255,255,0.05)",
  border:     "1px solid rgba(255,255,255,0.08)",
};

function ResetContent() {
  const params   = useSearchParams();
  const router   = useRouter();
  const token    = params.get("token") ?? "";

  const [password,  setPassword]  = useState("");
  const [confirm,   setConfirm]   = useState("");
  const [showPass,  setShowPass]  = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [done,      setDone]      = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  if (!token) {
    return (
      <div className="text-center">
        <XCircle size={40} className="text-red-400 mx-auto mb-4" />
        <p className="text-white font-semibold mb-2">Неверная ссылка</p>
        <Link href="/forgot-password" className="text-fuchsia-400 text-sm">Запросить новую ссылку</Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setError("Пароли не совпадают"); return; }
    if (password.length < 8)  { setError("Минимум 8 символов"); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? "Ошибка. Попробуйте позже."); return; }
      setDone(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch {
      setError("Ошибка сети.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="text-center">
        <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5"
          style={{ background: "rgba(74,222,128,0.12)" }}>
          <CheckCircle size={28} className="text-green-400" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Пароль изменён!</h2>
        <p className="text-sm text-gray-400">Перенаправляем на страницу входа…</p>
      </div>
    );
  }

  return (
    <>
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: "rgba(217,70,239,0.15)" }}>
        <Lock size={22} className="text-fuchsia-400" />
      </div>
      <h1 className="text-2xl font-bold text-white mb-1">Новый пароль</h1>
      <p className="text-sm text-gray-500 mb-7">Придумайте надёжный пароль для вашего аккаунта.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Новый пароль</label>
          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 8 символов"
              required minLength={8}
              className="w-full rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder:text-gray-600 outline-none"
              style={INPUT_STYLE}
              onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
              onBlur={(e)  => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
            <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              onClick={() => setShowPass((v) => !v)}>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Повторите пароль</label>
          <input
            type={showPass ? "text" : "password"}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="••••••••"
            required
            className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none"
            style={INPUT_STYLE}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
            onBlur={(e)  => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        {error && <p className="text-red-400 text-xs text-center">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="vm-gradient-btn flex items-center justify-center gap-2 text-white font-semibold py-3.5 rounded-xl text-sm"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <><ArrowRight size={15} /> Сохранить пароль</>}
        </button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={spring}
      className="vm-card rounded-3xl p-8 w-full"
      style={{ background: "rgba(19,19,31,0.95)" }}
    >
      <Suspense>
        <ResetContent />
      </Suspense>
    </motion.div>
  );
}
