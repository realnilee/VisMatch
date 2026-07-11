"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CheckCircle, Crown, Coins, ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { Analytics } from "@/lib/analytics";

type PaymentStatus = "loading" | "succeeded" | "pending" | "canceled" | "error";

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paymentId = searchParams.get("payment_id") ?? searchParams.get("paymentId");
  const [status, setStatus] = useState<PaymentStatus>("loading");
  const [meta, setMeta] = useState<{ type?: string; amount?: number; metadata?: Record<string, string> } | null>(null);
  const confettiRef = useRef<HTMLCanvasElement>(null);
  const didFire = useRef(false);

  useEffect(() => {
    if (!paymentId) { setStatus("error"); return; }

    let attempts = 0;
    const poll = async () => {
      attempts++;
      try {
        const res = await fetch(`/api/payments/status/${paymentId}`);
        if (!res.ok) { setStatus("error"); return; }
        const data = await res.json() as { status: string; type: string; amount: number; metadata: Record<string, string> };
        setMeta(data);

        if (data.status === "SUCCEEDED") {
          setStatus("succeeded");
          Analytics.paymentSuccess(data.type, data.amount / 100);
        } else if (data.status === "CANCELED") {
          setStatus("canceled");
        } else if (attempts < 12) {
          setTimeout(poll, 2500);
        } else {
          setStatus("pending");
        }
      } catch {
        setStatus("error");
      }
    };
    poll();
  }, [paymentId]);

  // Confetti burst when succeeded
  useEffect(() => {
    if (status !== "succeeded" || didFire.current) return;
    didFire.current = true;

    import("canvas-confetti").then(({ default: confetti }) => {
      const count = 200;
      const defaults = { origin: { y: 0.6 }, colors: ["#D946EF", "#8B5CF6", "#EC4899", "#ffffff", "#f59e0b"] };
      const fire = (part: number, opts: Record<string, unknown>) => confetti({ ...defaults, ...opts, particleCount: Math.floor(count * part) });
      fire(0.25, { spread: 26, startVelocity: 55 });
      fire(0.2, { spread: 60 });
      fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
      fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
      fire(0.1, { spread: 120, startVelocity: 45 });
    });
  }, [status]);

  const isSubscription = meta?.type === "SUBSCRIPTION";
  const isCanceled = status === "canceled";

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ backgroundColor: "#0A0A14" }}>
      <canvas ref={confettiRef} className="fixed inset-0 pointer-events-none z-50" />

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="w-full max-w-md rounded-3xl p-8 text-center flex flex-col items-center gap-5"
        style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        {status === "loading" && (
          <>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(217,70,239,0.12)" }}>
              <div className="w-8 h-8 rounded-full border-3 border-fuchsia-500/30 border-t-fuchsia-500 animate-spin" />
            </div>
            <p className="text-white font-semibold text-lg">Проверяем платёж...</p>
            <p className="text-sm text-gray-500">Это займёт несколько секунд</p>
          </>
        )}

        {status === "succeeded" && (
          <>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.15 }}
              className="w-20 h-20 rounded-2xl flex items-center justify-center"
              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
            >
              {isSubscription
                ? <Crown size={36} className="text-white" />
                : <Coins size={36} className="text-white" />}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <div className="flex items-center justify-center gap-2 mb-2">
                <CheckCircle size={18} className="text-green-400" />
                <h1 className="text-2xl font-bold text-white">Оплата прошла!</h1>
              </div>
              <p className="text-gray-400 text-sm leading-relaxed">
                {isSubscription
                  ? `Подписка ${meta?.metadata?.plan ?? ""} активирована на 30 дней`
                  : `${meta?.metadata?.coins ?? ""} монет зачислено на кошелёк`}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="w-full rounded-2xl p-4 flex items-center gap-3"
              style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.1),rgba(139,92,246,0.08))", border: "1px solid rgba(217,70,239,0.2)" }}
            >
              <Sparkles size={16} className="text-fuchsia-400 shrink-0" />
              <p className="text-sm text-gray-300 text-left">
                {isSubscription
                  ? "Все премиум функции уже доступны. Наслаждайся!"
                  : "Монеты можно тратить на подарки, суперлайки и другие бонусы."}
              </p>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="flex flex-col gap-2.5 w-full">
              <Link
                href="/feed"
                className="w-full py-3.5 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
              >
                Перейти в ленту <ArrowRight size={15} />
              </Link>
              <Link
                href="/profile"
                className="w-full py-3 rounded-2xl text-gray-400 text-sm font-medium text-center"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                Мой профиль
              </Link>
            </motion.div>
          </>
        )}

        {status === "pending" && (
          <>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(234,179,8,0.12)" }}>
              <CheckCircle size={28} className="text-yellow-400" />
            </div>
            <h1 className="text-xl font-bold text-white">Платёж обрабатывается</h1>
            <p className="text-sm text-gray-500 leading-relaxed">
              Оплата занимает чуть больше времени. Монеты или подписка появятся автоматически в течение нескольких минут.
            </p>
            <Link href="/profile" className="w-full py-3 rounded-2xl text-white text-sm font-semibold text-center"
              style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
              Вернуться в профиль
            </Link>
          </>
        )}

        {(status === "canceled" || status === "error") && (
          <>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(239,68,68,0.12)" }}>
              <CheckCircle size={28} className="text-red-400" />
            </div>
            <h1 className="text-xl font-bold text-white">
              {isCanceled ? "Платёж отменён" : "Что-то пошло не так"}
            </h1>
            <p className="text-sm text-gray-500">
              {isCanceled ? "Деньги не были списаны." : "Попробуй ещё раз или обратись в поддержку."}
            </p>
            <div className="flex gap-2.5 w-full">
              <Link href="/premium" className="flex-1 py-3 rounded-2xl text-white text-sm font-semibold text-center"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
                Попробовать снова
              </Link>
              <Link href="/feed" className="flex-1 py-3 rounded-2xl text-gray-400 text-sm font-medium text-center"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                Главная
              </Link>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
