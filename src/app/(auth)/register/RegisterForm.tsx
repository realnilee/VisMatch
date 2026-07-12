"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Eye, EyeOff, ArrowRight, Loader2,
  ShieldCheck, BadgeCheck, XCircle, CheckCircle,
} from "lucide-react";
import { registerUser } from "@/server/actions/auth";
import { TurnstileWidget } from "@/components/shared/Turnstile";

// ── Persona SDK types (loaded from CDN on demand) ─────────────────────────────
interface PersonaClient {
  open(): void;
  cancel(): void;
}
interface PersonaClientCtor {
  new(opts: PersonaClientOptions): PersonaClient;
}
interface PersonaClientOptions {
  inquiryId?: string;
  sessionToken?: string;
  templateId?: string;
  onReady: () => void;
  onComplete: (args: { inquiryId: string; status: string }) => void;
  onCancel: () => void;
  onError: (err: unknown) => void;
}
declare global {
  interface Window { Persona?: { Client: PersonaClientCtor } }
}

const PERSONA_SDK_URL = "https://cdn.withpersona.com/dist/persona-v5-latest.js";

function loadPersonaSDK(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Persona) { resolve(); return; }
    // Remove any stale/failed script so we always get a fresh load
    const existing = document.querySelector(`script[src="${PERSONA_SDK_URL}"]`);
    if (existing) existing.remove();
    const s = document.createElement("script");
    s.src = PERSONA_SDK_URL;
    s.async = true;
    const timer = setTimeout(() => reject(new Error("Persona SDK timeout — проверь соединение")), 15000);
    s.onload = () => { clearTimeout(timer); window.Persona ? resolve() : reject(new Error("Persona SDK не инициализировался")); };
    s.onerror = () => { clearTimeout(timer); reject(new Error("Persona SDK не загрузился. Проверь соединение.")); };
    document.head.appendChild(s);
  });
}

// ── Component ─────────────────────────────────────────────────────────────────
type Phase =
  | "form"
  | "verify-idle"
  | "verify-loading"    // fetching URL / loading SDK
  | "verify-open"       // Persona modal open
  | "verify-approved"
  | "verify-rejected";

export function RegisterForm() {
  const router = useRouter();

  const [username, setUsername]         = useState("");
  const [email, setEmail]               = useState("");
  const [password, setPassword]         = useState("");
  const [confirmPass, setConfirmPass]   = useState("");
  const [showPass, setShowPass]         = useState(false);
  const [termsAccepted, setTerms]       = useState(false);
  const [error, setError]               = useState("");
  const [loading, setLoading]           = useState(false);
  const [phase, setPhase]               = useState<Phase>("form");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileKey, setTurnstileKey] = useState(0);

  // ── Step 1: register ────────────────────────────────────────────────────────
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
    if (!termsAccepted) {
      setError("Необходимо принять Пользовательское соглашение и Политику конфиденциальности");
      return;
    }
    setLoading(true);
    const res = await registerUser({ email, password, turnstileToken });
    if (res.error) { setError(res.error); setLoading(false); setTurnstileToken(""); setTurnstileKey((k) => k + 1); return; }

    const signInRes = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (signInRes?.error) {
      setError("Ошибка входа после регистрации. Попробуйте войти вручную.");
      return;
    }
    document.cookie = `pending_username=${encodeURIComponent(trimmedUsername)}; path=/; max-age=3600; SameSite=Lax`;
    setPhase("verify-idle");
  }

  // ── Step 2: fetch inquiry URL, open Persona SDK modal on all devices ────────
  async function handleVerify() {
    setPhase("verify-loading");
    setError("");
    try {
      // 1. Create Persona inquiry server-side
      const res = await fetch("/api/verification/start", { method: "POST" });
      const d = await res.json() as {
        url?: string; inquiryId?: string; sessionToken?: string; error?: string;
      };
      if (!res.ok || !d.url) {
        setError(d.error ?? "Ошибка запуска верификации.");
        setPhase("verify-idle");
        return;
      }

      // Dev bypass — no Persona, instant approve
      if (d.url.startsWith("/")) {
        setPhase("verify-approved");
        setTimeout(() => router.push("/onboarding"), 800);
        return;
      }

      // Load Persona SDK (cached after first load, works on both mobile & desktop)
      await loadPersonaSDK();

      if (!window.Persona) throw new Error("Persona SDK не инициализировался.");

      // Build client config:
      //    - Prefer inquiryId+sessionToken (pre-created server-side) for resuming
      //    - Fall back to templateId if sessionToken is missing (sandbox quirk)
      const TEMPLATE_ID = process.env.NEXT_PUBLIC_PERSONA_TEMPLATE_ID;
      const clientConfig: Omit<PersonaClientOptions, "onReady" | "onComplete" | "onCancel" | "onError"> =
        (d.inquiryId && d.sessionToken)
          ? { inquiryId: d.inquiryId, sessionToken: d.sessionToken }
          : TEMPLATE_ID
            ? { templateId: TEMPLATE_ID }
            : (() => { throw new Error("Нет конфигурации Persona: ни sessionToken, ни templateId."); })();

      // Open Persona as an overlay (modal iframe — works on mobile and desktop)
      const client = new window.Persona.Client({
        ...clientConfig,

        onReady: () => {
          client.open();
          setPhase("verify-open");
        },

        onComplete: async ({ inquiryId }) => {
          setPhase("verify-loading");
          try {
            const r = await fetch("/api/verification/complete", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ inquiryId }),
            });
            const result = await r.json() as { passed?: boolean };
            if (result.passed) {
              setPhase("verify-approved");
              setTimeout(() => router.push("/onboarding"), 800);
            } else {
              setPhase("verify-rejected");
            }
          } catch {
            setError("Ошибка проверки статуса верификации.");
            setPhase("verify-idle");
          }
        },

        onCancel: () => setPhase("verify-idle"),

        onError: (err) => {
          console.error("[Persona]", err);
          setError("Ошибка Persona. Попробуй ещё раз.");
          setPhase("verify-idle");
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ошибка сети.";
      setError(msg);
      setPhase("verify-idle");
    }
  }

  const inputStyle = {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.08)",
  };

  return (
    <div className="vm-card rounded-2xl p-8" style={{ background: "rgba(19,19,31,0.95)" }}>

      {/* ── PHASE 1: Registration form ── */}
      {phase === "form" && (
        <>
          <h1 className="text-2xl font-bold text-white mb-1">Регистрация</h1>
          <p className="text-sm text-gray-500 mb-7">Создай аккаунт и начни знакомиться ✦</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
                onBlur={(e)  => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
              />
              <p className="text-xs text-gray-600 mt-1">Только латиница, цифры и _ · 3–20 символов</p>
            </div>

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
                onBlur={(e)  => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
              />
            </div>

            {/* Terms checkbox */}
            <label className="flex items-start gap-3 cursor-pointer group">
              <div className="relative shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => { setTerms(e.target.checked); setError(""); }}
                  className="sr-only"
                />
                <div
                  className="w-5 h-5 rounded-md flex items-center justify-center transition-all"
                  style={{
                    background: termsAccepted ? "linear-gradient(135deg,#D946EF,#8B5CF6)" : "rgba(255,255,255,0.05)",
                    border: termsAccepted ? "none" : "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  {termsAccepted && (
                    <svg width="11" height="8" viewBox="0 0 11 8" fill="none">
                      <path d="M1 4L4 7L10 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-xs text-gray-500 leading-relaxed">
                Я принимаю{" "}
                <Link href="/terms" target="_blank" className="text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
                  Пользовательское соглашение
                </Link>{" "}
                и{" "}
                <Link href="/privacy" target="_blank" className="text-fuchsia-400 hover:text-fuchsia-300 transition-colors">
                  Политику конфиденциальности
                </Link>
              </span>
            </label>

            <TurnstileWidget
              key={turnstileKey}
              onSuccess={setTurnstileToken}
              onExpire={() => { setTurnstileToken(""); setTurnstileKey((k) => k + 1); }}
              onError={() => { setTurnstileToken(""); setTurnstileKey((k) => k + 1); }}
            />

            {error && <p className="text-red-400 text-xs text-center">{error}</p>}

            <button
              type="submit"
              disabled={loading || !termsAccepted || !turnstileToken}
              className="vm-gradient-btn mt-1 flex items-center justify-center gap-2 text-white font-semibold py-3.5 rounded-xl text-sm"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>Создать аккаунт <ArrowRight size={15} /></>
              )}
            </button>

          </form>

          <p className="text-center text-sm text-gray-500 mt-5">
            Уже есть аккаунт?{" "}
            <Link href="/login" className="text-fuchsia-400 hover:text-fuchsia-300 transition-colors font-medium">
              Войти
            </Link>
          </p>
        </>
      )}

      {/* ── PHASE 2: Age verification ── */}
      {phase !== "form" && (
        <>
          <div className="mb-1">
            <span className="text-xs text-gray-600">Аккаунт создан ✓</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Подтверди возраст</h1>
          <p className="text-sm text-gray-500 mb-6">VisMatch — платформа для взрослых 18+</p>

          {/* idle */}
          {phase === "verify-idle" && (
            <div className="flex flex-col gap-4">
              <div
                className="rounded-2xl p-4 flex flex-col gap-2"
                style={{ background: "rgba(217,70,239,0.06)", border: "1px solid rgba(217,70,239,0.12)" }}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <ShieldCheck size={13} className="text-fuchsia-400" />
                  <p className="text-xs text-fuchsia-300 font-semibold">Что проверяет Persona:</p>
                </div>
                {["Возраст 18+", "Живой человек (защита от ботов)", "Данные не хранятся на наших серверах"].map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <BadgeCheck size={12} className="text-fuchsia-400 shrink-0 mt-0.5" />
                    <span className="text-xs text-gray-400">{item}</span>
                  </div>
                ))}
              </div>

              {error && <p className="text-red-400 text-xs">{error}</p>}

              <button
                onClick={handleVerify}
                className="vm-gradient-btn flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-semibold text-sm"
              >
                <BadgeCheck size={15} /> Подтвердить возраст
              </button>
            </div>
          )}

          {/* loading / SDK opening */}
          {(phase === "verify-loading" || phase === "verify-open") && (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <Loader2 size={32} className="text-fuchsia-400 animate-spin" />
              <p className="text-gray-400 text-sm">
                {phase === "verify-loading" ? "Запускаем верификацию..." : "Следуй инструкциям в модальном окне Persona..."}
              </p>
            </div>
          )}

          {/* approved */}
          {phase === "verify-approved" && (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center"
                style={{ background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.25)" }}
              >
                <CheckCircle size={28} className="text-green-400" />
              </div>
              <div>
                <p className="text-white font-semibold">Возраст подтверждён!</p>
                <p className="text-xs text-gray-500 mt-1">Переходим к созданию профиля...</p>
              </div>
              <Loader2 size={16} className="text-fuchsia-400 animate-spin" />
            </div>
          )}

          {/* rejected */}
          {phase === "verify-rejected" && (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center"
                style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}
              >
                <XCircle size={28} className="text-red-400" />
              </div>
              <div>
                <p className="text-white font-semibold">Верификация не пройдена</p>
                <p className="text-xs text-gray-500 mt-1 max-w-xs">
                  Persona не подтвердила возраст 18+. VisMatch доступен только для совершеннолетних.
                </p>
              </div>
              <button
                onClick={() => { setPhase("verify-idle"); setError(""); }}
                className="px-5 py-2.5 rounded-xl text-sm text-white font-medium"
                style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.3)" }}
              >
                Попробовать снова
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
