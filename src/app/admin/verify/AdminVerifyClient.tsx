"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, XCircle, Loader2, Clock, AlertTriangle } from "lucide-react";

interface VerifyRequest {
  profileId: string;
  displayName: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  verifyPhoto: string | null;
  photos: string[];
  submittedAt: string;
  age: number | null;
  gender: string;
  city: string | null;
  country: string;
  bio: string | null;
  verifyStatus: string;
  verifiedAt: string | null;
}

export function AdminVerifyClient({ requests: initial }: { requests: VerifyRequest[] }) {
  const router = useRouter();
  const [requests, setRequests] = useState(initial);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function act(profileId: string, action: "approve" | "reject") {
    setLoading(profileId + action);
    setError("");
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, action }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error ?? "Ошибка");
      } else {
        setRequests((prev) => prev.filter((r) => r.profileId !== profileId));
        router.refresh();
      }
    } catch {
      setError("Ошибка сети");
    } finally {
      setLoading(null);
    }
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-4xl">✅</p>
        <p className="text-gray-400 text-sm">Все заявки обработаны</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-red-400 text-sm">{error}</p>}
      {requests.map((req) => (
        <div
          key={req.profileId}
          className="rounded-2xl overflow-hidden"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" }}
        >
          {/* Header */}
          <div className="p-5 flex items-center gap-4 border-b border-white/[0.06]">
            <div
              className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center shrink-0"
              style={{ background: "rgba(217,70,239,0.15)" }}
            >
              {req.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={req.avatarUrl} alt={req.displayName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-fuchsia-300 font-bold">{req.displayName[0]}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-white font-semibold truncate">{req.displayName}{req.age ? `, ${req.age}` : ""}</p>
                {req.verifyStatus === "PENDING" && (
                  <span className="flex items-center gap-1 text-[10px] text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded-full">
                    <Clock size={10} /> В процессе
                  </span>
                )}
                {req.verifyStatus === "REJECTED" && (
                  <span className="flex items-center gap-1 text-[10px] text-red-400 bg-red-400/10 px-2 py-0.5 rounded-full">
                    <XCircle size={10} /> Отклонено
                  </span>
                )}
                {req.verifyStatus === "PENDING_REVIEW" && (
                  <span className="flex items-center gap-1 text-[10px] text-orange-400 bg-orange-400/10 px-2 py-0.5 rounded-full">
                    <AlertTriangle size={10} /> Фото изменены
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 truncate">@{req.username} · {req.email}</p>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                {req.gender && <span className="text-xs text-gray-400">{req.gender}</span>}
                {req.city && <span className="text-xs text-gray-400">{req.city}, {req.country}</span>}
              </div>
              {req.bio && <p className="text-xs text-gray-500 mt-1 line-clamp-2 italic">&ldquo;{req.bio}&rdquo;</p>}
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                <p className="text-xs text-gray-600">
                  Обновлено: {new Date(req.submittedAt).toLocaleString("ru-RU")}
                </p>
              </div>
            </div>
          </div>

          {/* Selfie + profile photos */}
          <div className="p-5 flex gap-4 flex-wrap">
            {req.verifyPhoto && (
              <div className="flex flex-col gap-1.5">
                <p className="text-xs text-gray-500">Селфи</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={req.verifyPhoto}
                  alt="Selfie"
                  className="w-36 h-48 object-cover rounded-xl"
                  style={{ border: "2px solid rgba(217,70,239,0.3)" }}
                />
              </div>
            )}
            {req.photos.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className="text-xs text-gray-500">Фото профиля</p>
                <div className="flex gap-2 flex-wrap">
                  {req.photos.map((url, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={url}
                      alt={`photo ${i + 1}`}
                      className="w-24 h-32 object-cover rounded-xl"
                      style={{ border: "1px solid rgba(255,255,255,0.08)" }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="px-5 pb-5 flex gap-3">
            <button
              onClick={() => act(req.profileId, "approve")}
              disabled={!!loading}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-50"
              style={{ background: "rgba(34,197,94,0.85)" }}
            >
              {loading === req.profileId + "approve" ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <CheckCircle size={14} />
              )}
              Подтвердить
            </button>
            <button
              onClick={() => act(req.profileId, "reject")}
              disabled={!!loading}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all hover:brightness-110 disabled:opacity-50"
              style={{ background: "rgba(239,68,68,0.8)" }}
            >
              {loading === req.profileId + "reject" ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <XCircle size={14} />
              )}
              Отклонить
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
