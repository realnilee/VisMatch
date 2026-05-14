"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, Loader2, ShieldAlert, CheckCircle2 } from "lucide-react";
import { registerUser } from "@/server/actions/auth";

type Stage = "agegate" | "form";

export default function RegisterPage() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("agegate");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirmPass) {
      setError("Пароли не совпадают");
      return;
    }
    setLoading(true);
    const res = await registerUser({ email, password, displayName });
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
      router.push("/onboarding");
    }
  }

  if (stage === "agegate") {
    return (
      <div
        className="vm-card rounded-2xl p-8 text-center"
        style={{ background: "rgba(19,19,31,0.95)" }}
      >
        <div
          className="w-16 h-16 rounded-full mx-auto mb-5 flex items-center justify-center text-2xl font-bold"
          style={{ background: "linear-gradient(135deg, #D946EF, #8B5CF6)" }}
        >
          18+
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Подтверждение возраста</h1>
        <p className="text-sm text-gray-400 mb-7 leading-relaxed">
          VisMatch — сайт для взрослых. Для доступа необходимо подтвердить, что вам исполнилось 18 лет.
        </p>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => setStage("form")}
            className="vm-gradient-btn flex items-center justify-center gap-2 text-white font-semibold py-3.5 rounded-xl text-sm"
          >
            <CheckCircle2 size={16} />
            Мне исполнилось 18 лет
          </button>
          <Link
            href="/"
            className="flex items-center justify-center gap-2 text-gray-400 hover:text-gray-300 py-3 text-sm transition-colors"
          >
            <ShieldAlert size={14} />
            Мне нет 18 — вернуться
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className="vm-card rounded-2xl p-8"
      style={{ background: "rgba(19,19,31,0.95)" }}
    >
      <h1 className="text-2xl font-bold text-white mb-1">Регистрация</h1>
      <p className="text-sm text-gray-500 mb-7">Создай аккаунт и начни знакомиться ✦</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Display name */}
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Твоё имя</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Алексей"
            required
            maxLength={40}
            className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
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
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(217,70,239,0.45)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        {/* Password */}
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
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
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

        {/* Confirm password */}
        <div>
          <label className="block text-xs text-gray-400 mb-1.5">Повтори пароль</label>
          <input
            type={showPass ? "text" : "password"}
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            placeholder="••••••••"
            required
            className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none transition-colors"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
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
