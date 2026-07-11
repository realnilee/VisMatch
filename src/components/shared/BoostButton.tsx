"use client";

import { useEffect, useState, useCallback } from "react";
import { Zap, X, CheckCircle, Clock } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Analytics } from "@/lib/analytics";
import type { Plan } from "@/lib/plans";

interface BoostState {
  available: boolean;
  plan: Plan;
  lastBoostAt: string | null;
}

function msToHms(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}ч ${m}м`;
  if (m > 0) return `${m}м ${s}с`;
  return `${s}с`;
}

function Countdown({ nextAt }: { nextAt: Date }) {
  const [remaining, setRemaining] = useState(nextAt.getTime() - Date.now());

  useEffect(() => {
    const iv = setInterval(() => {
      const r = nextAt.getTime() - Date.now();
      setRemaining(r);
      if (r <= 0) clearInterval(iv);
    }, 1000);
    return () => clearInterval(iv);
  }, [nextAt]);

  if (remaining <= 0) return <span className="text-green-400">Доступен!</span>;
  return <span>{msToHms(remaining)}</span>;
}

export function BoostButton({ plan }: { plan: Plan }) {
  const [state, setState] = useState<BoostState | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activated, setActivated] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/boost");
      if (res.ok) setState(await res.json() as BoostState);
    } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);

  async function activate() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/boost", { method: "POST" });
      const d = await res.json() as { success?: boolean; error?: string; code?: string };
      if (d.success) {
        setActivated(true);
        Analytics.boostActivated(plan);
        setState((prev) => prev ? { ...prev, available: false } : prev);
        setTimeout(() => { setOpen(false); setActivated(false); load(); }, 2500);
      } else {
        setError(d.error ?? "Ошибка активации");
      }
    } catch {
      setError("Ошибка сети");
    } finally {
      setLoading(false);
    }
  }

  if (plan === "FREE") return null;

  const cooldownHours = plan === "VIP" ? 8 : 24;
  const nextAt = state?.lastBoostAt
    ? new Date(new Date(state.lastBoostAt).getTime() + cooldownHours * 3600_000)
    : null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-[1.03] active:scale-[0.97]"
        style={{
          background: state?.available
            ? "linear-gradient(135deg,#f59e0b,#D946EF)"
            : "rgba(255,255,255,0.06)",
          border: state?.available ? "none" : "1px solid rgba(255,255,255,0.09)",
        }}
      >
        <Zap size={13} fill={state?.available ? "currentColor" : "none"} />
        {state?.available ? "Boost" : "Boost"}
        {!state?.available && nextAt && (
          <span className="text-[10px] text-gray-500 ml-0.5">
            <Countdown nextAt={nextAt} />
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center px-4 pb-4 sm:pb-0"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(10px)" }}
            onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 24 }}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="w-full max-w-sm rounded-3xl p-6 flex flex-col gap-4 relative"
              style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.1)" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button onClick={() => setOpen(false)} className="absolute right-4 top-4 text-gray-600 hover:text-white transition-colors">
                <X size={16} />
              </button>

              {activated ? (
                <div className="flex flex-col items-center gap-3 py-4 text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    className="w-16 h-16 rounded-2xl flex items-center justify-center"
                    style={{ background: "linear-gradient(135deg,#f59e0b,#D946EF)" }}
                  >
                    <Zap size={28} className="text-white" fill="currentColor" />
                  </motion.div>
                  <CheckCircle size={20} className="text-green-400" />
                  <p className="text-white font-bold text-lg">Boost активирован!</p>
                  <p className="text-sm text-gray-500">Твой профиль в топе ленты на 30 минут</p>
                </div>
              ) : (
                <>
                  {/* Header */}
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                      style={{ background: "linear-gradient(135deg,#f59e0b,#D946EF)" }}>
                      <Zap size={22} className="text-white" fill="currentColor" />
                    </div>
                    <div>
                      <h2 className="text-white font-bold text-lg leading-none">Boost профиля</h2>
                      <p className="text-xs text-gray-500 mt-0.5">Топ ленты на 30 минут</p>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="space-y-2.5 rounded-2xl p-4"
                    style={{ background: "rgba(217,70,239,0.06)", border: "1px solid rgba(217,70,239,0.12)" }}>
                    {[
                      "Профиль показывается первым другим пользователям",
                      `Cooldown: ${cooldownHours} часов после активации`,
                      plan === "VIP" ? "VIP: 3 Boost в день" : "Plus: 1 Boost в день",
                    ].map((t) => (
                      <div key={t} className="flex items-start gap-2 text-sm text-gray-300">
                        <Zap size={12} className="text-fuchsia-400 mt-0.5 shrink-0" />
                        {t}
                      </div>
                    ))}
                  </div>

                  {/* Cooldown status */}
                  {!state?.available && nextAt && (
                    <div className="flex items-center gap-2 text-sm rounded-xl p-3"
                      style={{ background: "rgba(234,179,8,0.08)", border: "1px solid rgba(234,179,8,0.2)" }}>
                      <Clock size={14} className="text-yellow-400 shrink-0" />
                      <span className="text-yellow-300">
                        Следующий Boost через <Countdown nextAt={nextAt} />
                      </span>
                    </div>
                  )}

                  {error && <p className="text-xs text-red-400">{error}</p>}

                  <button
                    onClick={activate}
                    disabled={!state?.available || loading}
                    className="w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    style={{
                      background: state?.available
                        ? "linear-gradient(135deg,#f59e0b,#D946EF)"
                        : "rgba(255,255,255,0.05)",
                    }}
                  >
                    {loading
                      ? <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      : <><Zap size={16} fill="currentColor" /> {state?.available ? "Активировать Boost" : "Boost недоступен"}</>
                    }
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
