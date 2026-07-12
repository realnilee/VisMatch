"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Loader2, ShieldCheck, XCircle, CheckCircle } from "lucide-react";
import { LogoIcon } from "@/components/landing/LogoIcon";

type Phase = "idle" | "loading" | "open" | "checking" | "approved" | "declined";

export function VerifyGate({ hasProfile }: { hasProfile: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  function startPolling() {
    let attempts = 0;
    pollRef.current = setInterval(async () => {
      attempts++;
      try {
        const r = await fetch("/api/verify/status");
        const { verified } = (await r.json()) as { verified: boolean };
        if (verified) {
          clearInterval(pollRef.current!);
          setPhase("approved");
          setTimeout(() => { window.location.href = hasProfile ? "/feed" : "/onboarding"; }, 1000);
        }
      } catch { /* ignore */ }
      if (attempts >= 30) {
        clearInterval(pollRef.current!);
        setPhase("idle");
        setError("Верификация обрабатывается. Если статус не обновился — подожди минуту и обнови страницу.");
      }
    }, 2000);
  }

  async function handleVerify() {
    setPhase("loading");
    setError("");
    try {
      const res = await fetch("/api/verify", { method: "POST" });
      const d = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !d.url) {
        setError(d.error ?? "Ошибка запуска верификации. Попробуй снова.");
        setPhase("idle");
        return;
      }

      const { DiditSdk } = await import("@didit-protocol/sdk-web");
      DiditSdk.shared.onComplete = (result) => {
        const status = (result as unknown as { status?: string }).status;
        if (status === "cancelled") { setPhase("idle"); return; }
        if (status === "failed") {
          setError("Ошибка верификации. Попробуй ещё раз.");
          setPhase("idle");
          return;
        }
        setPhase("checking");
        startPolling();
      };
      DiditSdk.shared.startVerification({ url: d.url });
      setPhase("open");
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

        <div className="flex items-center gap-2">
          <LogoIcon size={32} />
          <span className="text-xl font-bold">
            <span className="text-white">Vis</span>
            <span className="vm-gradient-text">Match</span>
          </span>
        </div>

        <div
          className="w-full rounded-3xl p-8 flex flex-col items-center gap-6 text-center"
          style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {phase === "approved" && (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.25)" }}>
                <CheckCircle size={28} className="text-green-400" />
              </div>
              <div>
                <p className="text-white font-bold text-lg">Возраст подтверждён!</p>
                <p className="text-xs text-gray-500 mt-1">Переходим...</p>
              </div>
              <Loader2 size={16} className="text-fuchsia-400 animate-spin" />
            </>
          )}

          {phase === "declined" && (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.2)" }}>
                <XCircle size={28} className="text-red-400" />
              </div>
              <div>
                <p className="text-white font-bold text-lg">Верификация не пройдена</p>
                <p className="text-gray-400 text-sm mt-2 leading-relaxed">
                  Didit не подтвердил возраст 18+. VisMatch доступен только для совершеннолетних.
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

          {(phase === "loading" || phase === "open" || phase === "checking") && (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(217,70,239,0.12)", border: "1px solid rgba(217,70,239,0.2)" }}>
                <Loader2 size={28} className="text-fuchsia-400 animate-spin" />
              </div>
              <div>
                <p className="text-white font-bold text-lg">
                  {phase === "loading" && "Запускаем верификацию..."}
                  {phase === "open" && "Следуй инструкциям Didit..."}
                  {phase === "checking" && "Проверяем результат..."}
                </p>
                {phase === "checking" && (
                  <p className="text-gray-500 text-xs mt-1">Обычно занимает несколько секунд</p>
                )}
              </div>
            </>
          )}

          {phase === "idle" && (
            <>
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: "rgba(217,70,239,0.12)", border: "1px solid rgba(217,70,239,0.2)" }}>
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
                <p className="text-xs text-fuchsia-300 font-semibold mb-1">Что проверяет Didit:</p>
                {["Возраст 18+", "Живой человек (защита от ботов)", "Данные не хранятся на наших серверах"].map((item) => (
                  <div key={item} className="flex items-start gap-2">
                    <BadgeCheck size={13} className="text-fuchsia-400 shrink-0 mt-0.5" />
                    <span className="text-xs text-gray-400">{item}</span>
                  </div>
                ))}
              </div>

              {error && <p className="text-xs text-red-400 text-center">{error}</p>}

              <button
                onClick={handleVerify}
                className="vm-gradient-btn w-full py-3.5 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                <BadgeCheck size={15} /> Подтвердить возраст через Didit
              </button>
            </>
          )}
        </div>

        <p className="text-xs text-gray-700 text-center">
          Верификация выполняется через Didit — независимый сервис проверки возраста
        </p>
      </div>
    </div>
  );
}
