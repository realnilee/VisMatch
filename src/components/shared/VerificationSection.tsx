"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, CheckCircle, Clock, XCircle, Camera, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

type VRStatus = "NONE" | "PENDING" | "APPROVED" | "REJECTED";

interface Props {
  isVerified: boolean;
  vrStatus: VRStatus;
}

export function VerificationSection({ isVerified, vrStatus }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<VRStatus>(vrStatus);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  if (isVerified) {
    return (
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: "rgba(59,130,246,0.15)" }}>
          <CheckCircle size={15} className="text-blue-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Аккаунт подтверждён</p>
          <p className="text-xs text-gray-500">Синяя галочка Verified активна на профиле</p>
        </div>
      </div>
    );
  }

  if (status === "PENDING") {
    return (
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
          style={{ background: "rgba(234,179,8,0.12)" }}>
          <Clock size={15} className="text-yellow-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Заявка на проверке</p>
          <p className="text-xs text-gray-500">Администратор проверит селфи и выдаст галочку</p>
        </div>
      </div>
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setError("");
    e.target.value = "";
  }

  async function handleSubmit() {
    if (!file) { setError("Выбери фото"); return; }
    setLoading(true);
    setError("");
    const fd = new FormData();
    fd.append("selfie", file);
    try {
      const res = await fetch("/api/verification-request", { method: "POST", body: fd });
      const d = await res.json() as { success?: boolean; error?: string };
      if (!res.ok || !d.success) { setError(d.error ?? "Ошибка отправки"); setLoading(false); return; }
      setStatus("PENDING");
      setOpen(false);
      setPreview(null);
      setFile(null);
      router.refresh();
    } catch {
      setError("Ошибка сети, попробуй ещё раз");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {status === "REJECTED" && (
        <div className="flex items-center gap-2 text-sm text-red-400">
          <XCircle size={14} />
          Заявка отклонена — можешь отправить снова
        </div>
      )}

      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5"
          style={{ background: "rgba(217,70,239,0.12)" }}>
          <BadgeCheck size={15} className="text-fuchsia-400" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-white mb-0.5">Получить галочку Verified</p>
          <p className="text-xs text-gray-500 leading-relaxed mb-3">
            Отправь селфи — администратор проверит и выдаст синюю галочку на профиль. Повышает доверие других пользователей.
          </p>
          <button
            onClick={() => setOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-white transition-all hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: "linear-gradient(135deg,#3b82f6,#1d4ed8)" }}
          >
            <Camera size={13} />
            Отправить селфи
          </button>
        </div>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center px-4 pb-4 sm:pb-0"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(10px)" }}
            onClick={(e) => { if (e.target === e.currentTarget) { setOpen(false); setPreview(null); setFile(null); } }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="w-full max-w-sm rounded-2xl p-5 flex flex-col gap-4"
              style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.1)" }}
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <h2 className="text-base font-bold text-white mb-1">Верификация профиля</h2>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Сделай чёткое фото лица — без фильтров, хорошее освещение. После проверки администратором появится галочка Verified.
                </p>
              </div>

              {/* Photo picker */}
              <div
                className="relative w-full aspect-[4/3] rounded-xl overflow-hidden cursor-pointer flex items-center justify-center"
                style={{ background: "rgba(255,255,255,0.03)", border: "1.5px dashed rgba(255,255,255,0.12)" }}
                onClick={() => inputRef.current?.click()}
              >
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-gray-600">
                    <Camera size={28} />
                    <span className="text-xs">Нажми, чтобы выбрать фото</span>
                  </div>
                )}
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              {error && <p className="text-xs text-red-400">{error}</p>}

              <div className="flex gap-2">
                <button
                  onClick={() => { setOpen(false); setPreview(null); setFile(null); setError(""); }}
                  className="flex-1 py-2.5 rounded-xl text-sm text-gray-400 transition-colors hover:text-white"
                  style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
                >
                  Отмена
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!file || loading}
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg,#3b82f6,#1d4ed8)" }}
                >
                  {loading ? <Loader2 size={14} className="animate-spin" /> : <BadgeCheck size={14} />}
                  {loading ? "Отправляем..." : "Отправить"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
