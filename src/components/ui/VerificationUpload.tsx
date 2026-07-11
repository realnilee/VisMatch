"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck, Loader2, CheckCircle, Clock,
  XCircle, AlertTriangle, ShieldCheck, ExternalLink,
} from "lucide-react";

type Status = "NONE" | "PENDING" | "APPROVED" | "REJECTED" | "PENDING_REVIEW" | "MANUAL_REVIEW";

interface Props {
  status: Status;
}

export function VerificationUpload({ status: initialStatus }: Props) {
  const [status, setStatus] = useState<Status>(initialStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  if (status === "APPROVED") {
    return (
      <div className="flex items-center gap-2 text-sm text-green-400">
        <CheckCircle size={15} />
        Аккаунт верифицирован
      </div>
    );
  }

  if (status === "PENDING") {
    return (
      <div className="flex items-center gap-2 text-sm text-yellow-400">
        <Clock size={15} />
        Верификация в процессе
      </div>
    );
  }

  async function handleVerify() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/verification/start", { method: "POST" });
      const d = await res.json() as { url?: string; error?: string };

      if (!res.ok || !d.url) {
        setError(d.error ?? "Ошибка запуска верификации. Попробуй снова.");
        setLoading(false);
        return;
      }

      // Internal redirect (dev bypass) vs external Yoti URL
      if (d.url.startsWith("/")) {
        setStatus("APPROVED");
        router.refresh();
      } else {
        setStatus("PENDING");
        window.location.href = d.url;
      }
    } catch {
      setError("Ошибка сети. Попробуй ещё раз.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Status banners */}
      {(status === "PENDING_REVIEW" || status === "MANUAL_REVIEW") && (
        <div className="flex items-center gap-2 text-sm text-yellow-400">
          <AlertTriangle size={15} />
          {status === "MANUAL_REVIEW"
            ? "Фото на проверке у администратора"
            : "Фото обновлены — нужна повторная верификация"}
        </div>
      )}
      {status === "REJECTED" && (
        <div className="flex items-center gap-2 text-sm text-red-400">
          <XCircle size={15} />
          Верификация не пройдена — попробуй снова
        </div>
      )}

      {/* Info block */}
      {status !== "MANUAL_REVIEW" && (
        <div
          className="rounded-xl p-3 flex flex-col gap-1.5"
          style={{ background: "rgba(217,70,239,0.06)", border: "1px solid rgba(217,70,239,0.12)" }}
        >
          <div className="flex items-center gap-1.5 mb-0.5">
            <ShieldCheck size={13} className="text-fuchsia-400" />
            <p className="text-xs text-fuchsia-300 font-semibold">Что проверяет Persona:</p>
          </div>
          <ul className="text-xs text-gray-400 space-y-0.5 list-disc list-inside">
            <li>Документ, удостоверяющий личность (паспорт / ID)</li>
            <li>Селфи для подтверждения личности</li>
            <li>Возраст 18+</li>
          </ul>
          <p className="text-[11px] text-gray-600 mt-0.5">
            Перенаправит на защищённую страницу Persona. Данные документа не хранятся на наших серверах.
          </p>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-400">{error}</p>
      )}

      {status !== "MANUAL_REVIEW" && (
        <button
          onClick={handleVerify}
          disabled={loading}
          className="flex items-center gap-2 text-sm font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          style={{ color: loading ? "#9ca3af" : "#c084fc" }}
        >
          {loading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <BadgeCheck size={15} />
          )}
          {loading
            ? "Подключаемся к Persona..."
            : status === "PENDING_REVIEW"
            ? "Пройти верификацию повторно"
            : "Верифицировать через Persona"}
          {!loading && <ExternalLink size={11} className="opacity-50" />}
        </button>
      )}
    </div>
  );
}
