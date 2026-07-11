"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck, BadgeCheck, XCircle, AlertTriangle,
  Clock, Check, X, Loader2, User,
} from "lucide-react";

interface Session {
  id: string;
  provider: string;
  status: string;
  estimatedAge: number | null;
  livenessPassed: boolean | null;
  faceMatchScore: number | null;
  selfieUrl: string | null;
  failureReason: string | null;
  createdAt: string | Date;
  user: {
    id: string;
    email: string;
    profile: {
      displayName: string;
      username: string;
      avatarUrl: string | null;
      birthDate: string | Date;
      gender: string;
      city: string | null;
      country: string;
      verifyStatus: string;
      verificationReason: string | null;
      verifiedAt: string | Date | null;
    } | null;
  };
}

interface Props {
  sessions: Session[];
}

const STATUS_CHIP: Record<string, { label: string; color: string }> = {
  PENDING:       { label: "Ожидает",          color: "rgba(234,179,8,0.15)"  },
  MANUAL_REVIEW: { label: "Ручная проверка",   color: "rgba(217,70,239,0.12)" },
  APPROVED:      { label: "Одобрено",          color: "rgba(34,197,94,0.12)"  },
  REJECTED:      { label: "Отклонено",         color: "rgba(239,68,68,0.12)"  },
};

export function VerificationCenterClient({ sessions: initial }: Props) {
  const router = useRouter();
  const [sessions, setSessions] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectTarget, setRejectTarget] = useState<{ sessionId: string; userId: string } | null>(null);

  async function act(
    sessionId: string,
    userId: string,
    action: "approve" | "reject" | "block",
    reason?: string
  ) {
    setBusy(sessionId);
    try {
      const res = await fetch("/api/admin/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, userId, action, reason }),
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        router.refresh();
      }
    } finally {
      setBusy(null);
      setRejectTarget(null);
      setRejectReason("");
    }
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "rgba(217,70,239,0.15)" }}
        >
          <ShieldCheck size={18} className="text-fuchsia-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Центр верификации</h1>
          <p className="text-xs text-gray-500">
            Сессии, ожидающие ручной проверки · {sessions.length} активных
          </p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div
          className="rounded-2xl p-12 flex flex-col items-center gap-3"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <BadgeCheck size={36} className="text-green-400" />
          <p className="text-white font-medium">Очередь пуста</p>
          <p className="text-sm text-gray-500">Нет сессий, требующих ручной проверки.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {sessions.map((s) => {
            const p = s.user.profile;
            const age = p?.birthDate
              ? Math.floor((Date.now() - new Date(p.birthDate).getTime()) / (365.25 * 24 * 3600 * 1000))
              : null;
            const chip = STATUS_CHIP[s.status] ?? STATUS_CHIP.PENDING;

            return (
              <div
                key={s.id}
                className="rounded-2xl overflow-hidden"
                style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
              >
                <div className="p-5 flex flex-col sm:flex-row gap-5">
                  {/* Selfie */}
                  <div className="shrink-0">
                    {s.selfieUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.selfieUrl}
                        alt="Selfie"
                        className="w-28 h-36 object-cover rounded-xl"
                        style={{ border: "1px solid rgba(255,255,255,0.08)" }}
                      />
                    ) : (
                      <div
                        className="w-28 h-36 rounded-xl flex items-center justify-center"
                        style={{ background: "rgba(255,255,255,0.05)" }}
                      >
                        <User size={28} className="text-gray-600" />
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <p className="text-white font-semibold">
                          {p?.displayName ?? s.user.email}
                        </p>
                        <p className="text-xs text-gray-500">
                          @{p?.username} · {s.user.email}
                        </p>
                      </div>
                      <span
                        className="text-xs px-2.5 py-1 rounded-full"
                        style={{ background: chip.color, color: "#e5e7eb" }}
                      >
                        {chip.label}
                      </span>
                    </div>

                    {/* Profile stats */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-400">
                      {age && <span>Возраст профиля: {age} лет</span>}
                      {p?.gender && <span>Пол: {p.gender}</span>}
                      {(p?.city || p?.country) && <span>{[p.city, p.country].filter(Boolean).join(", ")}</span>}
                    </div>

                    {/* AI results */}
                    <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-xs">
                      <span className={s.estimatedAge && s.estimatedAge >= 18 ? "text-green-400" : "text-yellow-400"}>
                        Yoti возраст: {s.estimatedAge != null ? `~${s.estimatedAge} лет` : "—"}
                      </span>
                      <span className={s.livenessPassed ? "text-green-400" : "text-red-400"}>
                        Лайвнесс: {s.livenessPassed == null ? "—" : s.livenessPassed ? "✓ Пройден" : "✗ Не пройден"}
                      </span>
                      {s.faceMatchScore != null && (
                        <span className={s.faceMatchScore >= 0.75 ? "text-green-400" : s.faceMatchScore >= 0.45 ? "text-yellow-400" : "text-red-400"}>
                          Face match: {(s.faceMatchScore * 100).toFixed(0)}%
                        </span>
                      )}
                    </div>

                    {/* Failure reason */}
                    {(s.failureReason || p?.verificationReason) && (
                      <div
                        className="mt-3 flex items-start gap-2 px-3 py-2 rounded-lg text-xs text-yellow-300"
                        style={{ background: "rgba(234,179,8,0.08)" }}
                      >
                        <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                        {s.failureReason || p?.verificationReason}
                      </div>
                    )}

                    {/* Provider + time */}
                    <p className="text-xs text-gray-600 mt-2">
                      Провайдер: {s.provider} ·{" "}
                      {new Date(s.createdAt).toLocaleString("ru-RU")}
                    </p>
                  </div>

                  {/* Avatar reference */}
                  {p?.avatarUrl && (
                    <div className="shrink-0 hidden sm:block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.avatarUrl}
                        alt="Profile"
                        className="w-20 h-24 object-cover rounded-xl opacity-70"
                        style={{ border: "1px solid rgba(255,255,255,0.06)" }}
                      />
                      <p className="text-[10px] text-gray-600 text-center mt-1">Фото профиля</p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div
                  className="px-5 py-4 flex flex-wrap gap-3"
                  style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
                >
                  <button
                    onClick={() => act(s.id, s.user.id, "approve")}
                    disabled={busy === s.id}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 transition-opacity"
                    style={{ background: "rgba(34,197,94,0.18)", border: "1px solid rgba(34,197,94,0.3)" }}
                  >
                    {busy === s.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                    Одобрить
                  </button>

                  <button
                    onClick={() => setRejectTarget({ sessionId: s.id, userId: s.user.id })}
                    disabled={busy === s.id}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50 transition-opacity"
                    style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.25)" }}
                  >
                    <X size={13} />
                    Отклонить
                  </button>

                  <button
                    onClick={() => {
                      if (confirm(`Заблокировать аккаунт ${s.user.email}?`))
                        act(s.id, s.user.id, "block", "Аккаунт заблокирован администратором");
                    }}
                    disabled={busy === s.id}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm text-gray-400 disabled:opacity-50 transition-opacity"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                  >
                    <XCircle size={13} />
                    Заблокировать
                  </button>

                  <div className="flex items-center gap-1.5 text-xs text-gray-600 ml-auto">
                    <Clock size={12} />
                    {new Date(s.createdAt).toLocaleDateString("ru-RU")}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject reason modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.8)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setRejectTarget(null); }}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-6 flex flex-col gap-4"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <p className="text-white font-semibold">Причина отказа</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Укажи причину (будет отправлена пользователю)"
              rows={3}
              className="w-full rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none resize-none"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
            />
            <div className="flex gap-3">
              <button
                onClick={() => act(rejectTarget.sessionId, rejectTarget.userId, "reject", rejectReason || undefined)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium text-white"
                style={{ background: "rgba(239,68,68,0.25)", border: "1px solid rgba(239,68,68,0.3)" }}
              >
                Отклонить
              </button>
              <button
                onClick={() => { setRejectTarget(null); setRejectReason(""); }}
                className="flex-1 py-2.5 rounded-xl text-sm text-gray-400 border border-white/10"
              >
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
