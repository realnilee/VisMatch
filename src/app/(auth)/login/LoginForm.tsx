"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { TurnstileWidget } from "@/components/shared/Turnstile";

export function LoginForm() {
  const router = useRouter();
  const [email,          setEmail]          = useState("");
  const [password,       setPassword]       = useState("");
  const [showPass,       setShowPass]       = useState(false);
  const [error,          setError]          = useState("");
  const [loading,        setLoading]        = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey,   setTurnstileKey]   = useState(0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await signIn("credentials", {
      email,
      password,
      turnstileToken,
      redirect: false,
    });

    setLoading(false);

    if (res?.error) {
      setError("Неверный email или пароль");
      setTurnstileToken("");
      setTurnstileKey((k) => k + 1); // remount Turnstile to re-verify
    } else {
      router.push("/feed");
      router.refresh();
    }
  }

  const inputStyle = {
    background: "rgba(255,255,255,0.05)",
    border:     "1px solid rgba(255,255,255,0.08)",
  };

  return (
    <div className="vm-card rounded-2xl p-8" style={{ background: "rgba(19,19,31,0.95)" }}>
      <h1 className="text-2xl font-bold text-white mb-1">Вход</h1>
      <p className="text-sm text-gray-500 mb-7">Рады видеть тебя снова ✦</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
            className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
            style={inputStyle}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
            onBlur={(e)  => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs text-gray-400">Пароль</label>
            <Link href="/forgot-password"
              className="text-[11px] text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
              Забыли пароль?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
              onBlur={(e)  => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              onClick={() => setShowPass((v) => !v)}
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <TurnstileWidget
          key={turnstileKey}
          onSuccess={setTurnstileToken}
          onExpire={() => { setTurnstileToken(""); setTurnstileKey((k) => k + 1); }}
        />

        {error && <p className="text-red-400 text-xs text-center">{error}</p>}

        <button
          type="submit"
          disabled={loading || !turnstileToken}
          className="vm-gradient-btn mt-1 flex items-center justify-center gap-2 text-white font-semibold py-3.5 rounded-xl text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <>Войти <ArrowRight size={15} /></>
          )}
        </button>
      </form>

      <p className="text-center text-sm text-gray-500 mt-6">
        Нет аккаунта?{" "}
        <Link href="/register" className="text-fuchsia-400 hover:text-fuchsia-300 transition-colors font-medium">
          Регистрация
        </Link>
      </p>
    </div>
  );
}
