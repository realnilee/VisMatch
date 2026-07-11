"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle, XCircle, Clock, User, RefreshCw, BadgeCheck } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

type VerifRequest = {
  id: string;
  userId: string;
  selfieUrl: string;
  status: string;
  note: string | null;
  createdAt: string;
  user: {
    id: string;
    profile: {
      displayName: string;
      avatarUrl: string | null;
      birthDate: string;
      isVerified: boolean;
    } | null;
  };
};

function ageFromBirth(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24 * 365.25));
}

export default function VerificationRequestsPage() {
  const [requests, setRequests] = useState<VerifRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"PENDING" | "ALL">("PENDING");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState<Record<string, string>>({});
  const [selectedSelfie, setSelectedSelfie] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/verification-requests?status=${filter}`);
    const data = await res.json() as { requests: VerifRequest[] };
    setRequests(data.requests ?? []);
    setLoading(false);
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  async function act(id: string, action: "APPROVE" | "REJECT") {
    setProcessingId(id);
    await fetch("/api/admin/verification-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, note: rejectNote[id] }),
    });
    setProcessingId(null);
    setRequests((prev) => prev.filter((r) => r.id !== id));
  }

  const pending = requests.filter((r) => r.status === "PENDING");

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <BadgeCheck size={20} className="text-fuchsia-400" />
          <h1 className="text-xl font-bold text-white">Верификация профилей</h1>
          {pending.length > 0 && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold text-white"
              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
              {pending.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter(filter === "PENDING" ? "ALL" : "PENDING")}
            className="px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white transition-colors"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            {filter === "PENDING" ? "Показать все" : "Только ожидающие"}
          </button>
          <button
            onClick={load}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-white transition-colors"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-600">
          <div className="w-6 h-6 rounded-full border-2 border-fuchsia-500/30 border-t-fuchsia-500 animate-spin" />
        </div>
      ) : requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
          <CheckCircle size={40} className="text-green-500/40" />
          <p className="text-gray-500">Нет заявок на верификацию</p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {requests.map((r) => {
              const profile = r.user.profile;
              const age = profile ? ageFromBirth(profile.birthDate) : null;
              const isPending = r.status === "PENDING";

              return (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="rounded-2xl p-5"
                  style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.07)" }}
                >
                  <div className="flex gap-5">
                    {/* Profile photo */}
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <p className="text-[10px] text-gray-600 uppercase tracking-wider">Профиль</p>
                      <div
                        className="w-24 h-28 rounded-xl overflow-hidden cursor-pointer"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                      >
                        {profile?.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={profile.avatarUrl} alt="profile" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User size={24} className="text-gray-600" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Selfie */}
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <p className="text-[10px] text-gray-600 uppercase tracking-wider">Селфи</p>
                      <div
                        className="w-24 h-28 rounded-xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-fuchsia-500/50 transition-all"
                        style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                        onClick={() => setSelectedSelfie(r.selfieUrl)}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={r.selfieUrl} alt="selfie" className="w-full h-full object-cover" />
                      </div>
                    </div>

                    {/* Info + actions */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-white font-semibold">
                              {profile?.displayName ?? "—"}
                              {age !== null && <span className="text-gray-400 font-normal">, {age}</span>}
                            </p>
                            {!isPending && (
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                r.status === "APPROVED" ? "text-green-400" : "text-red-400"
                              }`}
                                style={{
                                  background: r.status === "APPROVED"
                                    ? "rgba(16,185,129,0.12)"
                                    : "rgba(239,68,68,0.12)",
                                }}>
                                {r.status === "APPROVED" ? "Одобрено" : "Отклонено"}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-600 mt-0.5">
                            ID: {r.userId.slice(0, 12)}... · {new Date(r.createdAt).toLocaleDateString("ru-RU", {
                              day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                            })}
                          </p>
                          {r.note && (
                            <p className="text-xs text-gray-500 mt-1 italic">{r.note}</p>
                          )}
                        </div>
                        {isPending && (
                          <div className="flex items-center gap-1.5 text-xs text-yellow-500">
                            <Clock size={12} />
                            Ожидает
                          </div>
                        )}
                      </div>

                      {isPending && (
                        <div className="space-y-2.5">
                          <input
                            type="text"
                            placeholder="Причина отклонения (необязательно)"
                            value={rejectNote[r.id] ?? ""}
                            onChange={(e) => setRejectNote((prev) => ({ ...prev, [r.id]: e.target.value }))}
                            className="w-full bg-transparent text-sm text-gray-300 placeholder-gray-600 px-3 py-2 rounded-xl outline-none"
                            style={{ border: "1px solid rgba(255,255,255,0.08)" }}
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => act(r.id, "APPROVE")}
                              disabled={processingId === r.id}
                              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                              style={{ background: "linear-gradient(135deg,#10b981,#059669)" }}
                            >
                              <CheckCircle size={14} />
                              Одобрить
                            </button>
                            <button
                              onClick={() => act(r.id, "REJECT")}
                              disabled={processingId === r.id}
                              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                              style={{ background: "linear-gradient(135deg,#ef4444,#dc2626)" }}
                            >
                              <XCircle size={14} />
                              Отклонить
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Selfie lightbox */}
      <AnimatePresence>
        {selectedSelfie && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
            onClick={() => setSelectedSelfie(null)}
          >
            <motion.img
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.85 }}
              src={selectedSelfie}
              alt="selfie enlarged"
              className="max-w-lg max-h-[80vh] rounded-2xl object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
