"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { registerUser } from "@/server/actions/auth";

export function RegisterForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const trimmedUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (!trimmedUsername || trimmedUsername.length < 3) {
      setError("Логин: минимум 3 символа, только латиница, цифры и _");
      return;
    }
    if (password !== confirmPass) {
      setError("Пароли не совпадают");
      return;
    }
    setLoading(true);
    const res = await registerUser({ email, password });
    if (res.error) {
      setError(res.error);
      setLoading(false);
      return;
    }
    const signInRes = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (signInRes?.error) {
      setError("Ошибка входа после регистрации. Попробуйте войти вручную.");
    } else {
      document.cookie = `pending_username=${encodeURIComponent(trimmedUsername)}; path=/; max-age=3600; SameSite=Lax`;
      router.push("/onboarding");
    }
  }

  const inputStyle = {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.08)",
  };

  return (
    <div
      className="vm-card rounded-2xl p-8"
      style={{ background: "rgba(19,19,31,0.95)" }}
    >
      <h1 className="text-2xl font-bold text-white mb-1">Регистрация</h1>
      <p className="text-sm text-gray-500 mb-7">Создай аккаунт и начни знакомиться ✦</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Логин */}
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Логин</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
            placeholder="alexey_99"
            required
            maxLength={20}
            className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
            style={inputStyle}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
          <p className="text-xs text-gray-600 mt-1">Только латиница, цифры и _ · 3–20 символов</p>
        </div>

        {/* Email */}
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
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        {/* Пароль */}
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Пароль</label>
          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 8 символов"
              required
              minLength={8}
              className="w-full rounded-xl px-4 py-3 pr-10 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
              style={inputStyle}
              onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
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

        {/* Повтори пароль */}
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Повтори пароль</label>
          <input
            type={showPass ? "text" : "password"}
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            placeholder="••••••••"
            required
            className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
            style={inputStyle}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        {error && <p className="text-red-400 text-xs text-center">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="vm-gradient-btn mt-1 flex items-center justify-center gap-2 text-white font-semibold py-3.5 rounded-xl text-sm"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <>
              Создать аккаунт
              <ArrowRight size={15} />
            </>
          )}
        </button>

        <p className="text-center text-xs text-gray-600 mt-1">
          Регистрируясь, вы принимаете{" "}
          <Link href="/terms" className="text-gray-500 hover:text-gray-400">
            правила сайта
          </Link>
        </p>
      </form>

      <p className="text-center text-sm text-gray-500 mt-5">
        Уже есть аккаунт?{" "}
        <Link
          href="/login"
          className="text-fuchsia-400 hover:text-fuchsia-300 transition-colors font-medium"
        >
          Войти
        </Link>
      </p>
    </div>
  );
}
