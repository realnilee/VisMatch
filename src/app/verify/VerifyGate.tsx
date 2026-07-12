"use client";

import { useState } from "react";
import { BadgeCheck, Loader2, ShieldCheck, XCircle, CheckCircle } from "lucide-react";
import { LogoIcon } from "@/components/landing/LogoIcon";

// ── Persona SDK types ─────────────────────────────────────────────────────────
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

type Phase = "idle" | "loading" | "open" | "approved" | "rejected";

export function VerifyGate({ hasProfile }: { hasProfile: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");

  async function handleVerify() {
    setPhase("loading");
    setError("");
    try {
      const res = await fetch("/api/verification/start", { method: "POST" });
      const d = await res.json() as { url?: string; inquiryId?: string; sessionToken?: string; error?: string };

      if (!res.ok || !d.url) {
        setError(d.error ?? "Ошибка запуска верификации. Попробуй снова.");
        setPhase("idle");
        return;
      }

      // Dev bypass — instant redirect
      if (d.url.startsWith("/")) {
        window.location.href = hasProfile ? "/feed" : "/onboarding";
        return;
      }

      // Load Persona SDK (works on mobile and desktop)
      await loadPersonaSDK();

      if (!window.Persona) throw new Error("Persona SDK не инициализировался.");

      const TEMPLATE_ID = process.env.NEXT_PUBLIC_PERSONA_TEMPLATE_ID;
      const clientConfig: Omit<PersonaClientOptions, "onReady" | "onComplete" | "onCancel" | "onError"> =
        (d.inquiryId && d.sessionToken)
          ? { inquiryId: d.inquiryId, sessionToken: d.sessionToken }
          : TEMPLATE_ID
            ? { templateId: TEMPLATE_ID }
            : (() => { throw new Error("Нет конфигурации Persona."); })();

      const client = new window.Persona.Client({
        ...clientConfig,

        onReady: () => {
          client.open();
          setPhase("open");
        },

        onComplete: async ({ inquiryId }) => {
          setPhase("loading");
          try {
            const r = await fetch("/api/verification/complete", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ inquiryId }),
            });
            const result = await r.json() as { passed?: boolean };
            if (result.passed) {
              setPhase("approved");
              setTimeout(() => { window.location.href = hasProfile ? "/feed" : "/onboarding"; }, 800);
            } else {
              setPhase("rejected");
            }
          } catch {
            setError("Ошибка проверки статуса верификации.");
            setPhase("idle");
          }
        },

        onCancel: () => setPhase("idle"),

        onError: (err) => {
          console.error("[Persona]", err);
          setError("Ошибка Persona. Попробуй ещё раз.");
          setPhase("idle");
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ошибка сети.";
      setError(msg);
      setPhase("idle");
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4"
      style={{ backgroundColor: "#0A0A14" }}
    >
      <div className="w-full max-w-sm flex flex-col items-center gap-8">

        {/* Logo */}
        <div className="flex items-center gap-2">
          <LogoIcon size={32} />
          <span className="text-xl font-bold">
            <span className="text-white">Vis</span>
            <span className="vm-gradient-text">Match</span>
          </span>
        </div>

        {/* Card */}
        <div
          className="w-full rounded-3xl p-8 flex flex-col items-center gap-6 text-center"
          style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {/* Approved */}
          {phase === "approved" && (
            <>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.25)" }}
              >
                <CheckCircle size={28} className="text-green-400" />
              </div>
              <div>
                <p className="text-white font-bold text-lg">Возраст подтверждён!</p>
                <p className="text-xs text-gray-500 mt-1">Переходим...</p>
              </div>
              <Loader2 size={16} className="text-fuchsia-400 animate-spin" />
            </>
          )}

          {/* Rejected */}
          {phase === "rejected" && (
            <>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}
              >
                <XCircle size={28} className="text-red-400" />
              </div>
              <div>
                <p className="text-white font-bold text-lg">Верификация не пройдена</p>
                <p className="text-gray-400 text-sm mt-2 leading-relaxed">
                  Persona не подтвердила возраст 18+. VisMatch доступен только для совершеннолетних пользователей.
                </p>
              </div>
              <button
                onClick={() => { setPhase("idle"); setError(""); }}
                className="w-full py-3 rounded-xl text-sm font-medium text-white transition-colors"
                style={{ background: "rgba(217,70,239,0.15)", border: "1px solid rgba(217,70,239,0.3)" }}
              >
                Попробовать снова
              </button>
            </>
          )}

          {/* Loading / SDK open */}
          {(phase === "loading" || phase === "open") && (
            <>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(217,70,239,0.12)", border: "1px solid rgba(217,70,239,0.2)" }}
              >
                <Loader2 size={28} className="text-fuchsia-400 animate-spin" />
              </div>
              <div>
                <p className="text-white font-bold text-lg">
                  {phase === "loading" ? "Запускаем верификацию..." : "Следуй инструкциям в окне Persona..."}
                </p>
              </div>
            </>
          )}

          {/* Idle */}
          {phase === "idle" && (
            <>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(217,70,239,0.12)", border: "1px solid rgba(217,70,239,0.2)" }}
              >
                <ShieldCheck size={28} className="text-fuchsia-400" />
              </div>

              <div>
                <p className="text-white font-bold text-lg">Подтверди возраст</p>
                <p className="text-gray-400 text-sm mt-2 leading-relaxed">
                  VisMatch — платформа для взрослых 18+. Верификация занимает меньше минуты и обеспечивает безопасность всех пользователей.
                </p>
              </div>

              <div
                className="w-full rounded-2xl p-4 text-left flex flex-col gap-2"
                style={{ background: "rgba(217,70,239,0.06)", border: "1px solid rgba(217,70,239,0.12)" }}
              >
                <p className="text-xs text-fuchsia-300 font-semibold mb-1">Что проверяет Persona:</p>
                {[
                  "Возраст 18+",
                  "Живой человек (защита от ботов)",
                  "Данные не хранятся на наших серверах",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <BadgeCheck size={13} className="text-fuchsia-400 shrink-0 mt-0.5" />
                    <span className="text-xs text-gray-400">{item}</span>
                  </div>
                ))}
              </div>

              {error && <p className="text-xs text-red-400">{error}</p>}

              <button
                onClick={handleVerify}
                className="vm-gradient-btn w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                <BadgeCheck size={15} /> Подтвердить возраст через Persona
              </button>
            </>
          )}
        </div>

        <p className="text-xs text-gray-700 text-center">
          Верификация выполняется через Persona — независимый сервис проверки возраста
        </p>
      </div>
    </div>
  );
}
