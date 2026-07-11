"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion } from "motion/react";
import { CheckCircle, XCircle, Clock, Mail, Loader2, ArrowRight } from "lucide-react";
import Link from "next/link";

const spring = { type: "spring" as const, stiffness: 280, damping: 26 };

// ── Resend button used in the pending state ────────────────────────────────────
function ResendButton({ email }: { email?: string | null }) {
  const [state, setState] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleResend() {
    setState("loading");
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error ?? "Ошибка. Попробуйте позже.");
        setState("error");
        return;
      }
      setState("sent");
    } catch {
      setErrorMsg("Ошибка сети.");
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <p className="text-green-400 text-sm flex items-center justify-center gap-1.5">
        <CheckCircle size={14} />
        Письмо отправлено повторно
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={handleResend}
        disabled={state === "loading"}
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white disabled:opacity-50 transition-opacity"
        style={{ background: "rgba(217,70,239,0.18)", border: "1px solid rgba(217,70,239,0.35)" }}
      >
        {state === "loading"
          ? <Loader2 size={14} className="animate-spin" />
          : <><ArrowRight size={14} /> Отправить письмо ещё раз</>}
      </button>
      {state === "error" && <p className="text-red-400 text-xs">{errorMsg}</p>}
      {email && <p className="text-gray-600 text-xs">на {email}</p>}
    </div>
  );
}

// ── Main content (depends on ?success / ?error / ?pending) ─────────────────────
function VerifyContent() {
  const params  = useSearchParams();
  const success = params.get("success") === "1";
  const pending = params.get("pending") === "1";
  const error   = params.get("error");
  const { update, data: session } = useSession();

  useEffect(() => {
    if (success) update();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [success]);

  // ── Success ────────────────────────────────────────────────────────────────
  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={spring}
        className="vm-card rounded-3xl p-8 text-center max-w-sm w-full mx-auto"
        style={{ background: "rgba(19,19,31,0.95)" }}
      >
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
          style={{ background: "rgba(74,222,128,0.15)" }}>
          <CheckCircle size={32} className="text-green-400" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Email подтверждён!</h1>
        <p className="text-sm text-gray-400 mb-6">Теперь у вас полный доступ к VisMatch.</p>
        <Link
          href="/feed"
          className="vm-gradient-btn block w-full py-3 rounded-xl text-white font-semibold text-sm text-center"
        >
          Перейти в ленту
        </Link>
      </motion.div>
    );
  }

  // ── Pending — clicked from in-app notification (or no params = same state)
  if (pending || (!success && !error)) {
    const email = session?.user?.email;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={spring}
        className="vm-card rounded-3xl p-8 text-center max-w-sm w-full mx-auto"
        style={{ background: "rgba(19,19,31,0.95)" }}
      >
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
          style={{ background: "rgba(217,70,239,0.12)", border: "1px solid rgba(217,70,239,0.25)" }}
        >
          <Mail size={32} className="text-fuchsia-400" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Проверьте почту</h1>
        <p className="text-sm text-gray-400 mb-2 leading-relaxed">
          Мы отправили письмо со ссылкой подтверждения
          {email ? <> на <span className="text-white font-medium">{email}</span></> : ""}.
        </p>
        <p className="text-xs text-gray-600 mb-6 leading-relaxed">
          Нажмите на кнопку в письме — это займёт секунду. Если письмо не пришло, проверьте папку «Спам».
        </p>
        <ResendButton email={email} />
        <Link href="/feed" className="block mt-5 text-xs text-gray-600 hover:text-gray-400 transition-colors">
          Вернуться в ленту
        </Link>
      </motion.div>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  const errorMsg =
    error === "expired" ? "Ссылка устарела. Запросите новое письмо." :
    error === "used"    ? "Ссылка уже использована." :
    "Неверная или недействительная ссылка.";

  const ErrorIcon = error === "expired" ? Clock : XCircle;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={spring}
      className="vm-card rounded-3xl p-8 text-center max-w-sm w-full mx-auto"
      style={{ background: "rgba(19,19,31,0.95)" }}
    >
      <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
        style={{ background: "rgba(248,113,113,0.12)" }}>
        <ErrorIcon size={32} className="text-red-400" />
      </div>
      <h1 className="text-xl font-bold text-white mb-2">Ссылка недействительна</h1>
      <p className="text-sm text-gray-400 mb-6">{errorMsg}</p>
      <ResendButton />
      <Link
        href="/feed"
        className="block mt-4 text-sm text-gray-500 hover:text-gray-300 transition-colors"
      >
        Вернуться в ленту
      </Link>
    </motion.div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyContent />
    </Suspense>
  );
}
