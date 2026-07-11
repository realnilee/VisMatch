"use client";

import { useRef, useState } from "react";
import { Crown, Play, Trash2, Upload, Lock, Loader2, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import type { Plan } from "@/lib/profile-utils";

interface VideoSectionProps {
  videoUrl: string | null;
  plan: Plan;
  /** Own profile — shows upload/delete controls */
  editable?: boolean;
  onVideoChange?: (url: string | null) => void;
}

export function VideoSection({ videoUrl, plan, editable = false, onVideoChange }: VideoSectionProps) {
  const isVip = plan === "VIP";
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      setError("Максимальный размер 50 МБ");
      return;
    }

    setError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("video", file);
      const res = await fetch("/api/video", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Ошибка загрузки");
        return;
      }
      onVideoChange?.(data.url);
    } catch {
      setError("Ошибка сети");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete() {
    setError("");
    setUploading(true);
    try {
      await fetch("/api/video", { method: "DELETE" });
      onVideoChange?.(null);
    } catch {
      setError("Ошибка удаления");
    } finally {
      setUploading(false);
    }
  }

  // Non-VIP locked state (viewing someone else's profile)
  if (!isVip && !editable) {
    return (
      <div
        className="vm-card rounded-2xl p-4 relative overflow-hidden"
        style={{ minHeight: 120 }}
      >
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Видео-профиль</p>
        <div
          className="rounded-xl flex flex-col items-center justify-center gap-2 py-8"
          style={{ background: "rgba(245,158,11,0.06)", border: "1px dashed rgba(245,158,11,0.25)" }}
        >
          <Lock size={20} className="text-amber-400 opacity-60" />
          <p className="text-amber-400/70 text-sm font-medium">VIP-контент</p>
          <p className="text-gray-600 text-xs text-center max-w-[180px]">
            Видео-профиль доступен только VIP-пользователям
          </p>
        </div>
      </div>
    );
  }

  // Own profile but not VIP yet
  if (editable && !isVip) {
    return (
      <div className="vm-card rounded-2xl p-4">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Видео-профиль</p>
        <div
          className="rounded-xl flex flex-col items-center justify-center gap-3 py-8"
          style={{ background: "rgba(245,158,11,0.06)", border: "1px dashed rgba(245,158,11,0.25)" }}
        >
          <Crown size={22} className="text-amber-400" />
          <p className="text-white text-sm font-semibold">Только для VIP</p>
          <p className="text-gray-400 text-xs text-center max-w-[220px]">
            Загрузи видео-визитку до 30 секунд — пусть тебя узнают живым
          </p>
          <a
            href="/premium"
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white"
            style={{ background: "linear-gradient(135deg,#f59e0b,#d97706)" }}
          >
            Получить VIP
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="vm-card rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-gray-500 uppercase tracking-wider">Видео-профиль</p>
        {editable && (
          <span
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
            style={{ background: "rgba(245,158,11,0.15)", color: "#f59e0b" }}
          >
            <Crown size={9} /> VIP
          </span>
        )}
      </div>

      {videoUrl ? (
        <div className="relative group">
          {/* Thumbnail + play overlay */}
          <div
            className="w-full rounded-xl overflow-hidden cursor-pointer relative"
            style={{ aspectRatio: "9/16", maxHeight: 340, background: "#0a0a14" }}
            onClick={() => setLightboxOpen(true)}
          >
            <video
              src={videoUrl}
              className="w-full h-full object-cover"
              muted
              playsInline
              preload="metadata"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background: "rgba(255,255,255,0.15)", backdropFilter: "blur(8px)" }}
              >
                <Play size={20} className="text-white ml-0.5" fill="white" />
              </div>
            </div>
          </div>

          {/* Controls (own profile) */}
          {editable && (
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="flex-1 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-all"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#9ca3af" }}
              >
                {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                Заменить
              </button>
              <button
                onClick={handleDelete}
                disabled={uploading}
                className="py-2 px-3 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-all"
                style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171" }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          )}
        </div>
      ) : editable ? (
        /* Upload prompt */
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="w-full rounded-xl flex flex-col items-center justify-center gap-2 py-10 transition-all"
          style={{ background: "rgba(255,255,255,0.02)", border: "2px dashed rgba(255,255,255,0.1)" }}
        >
          {uploading ? (
            <Loader2 size={24} className="text-fuchsia-400 animate-spin" />
          ) : (
            <>
              <Upload size={24} className="text-gray-500" />
              <p className="text-gray-400 text-sm font-medium">Загрузить видео</p>
              <p className="text-gray-600 text-xs">MP4 или WebM · до 30 с · до 50 МБ</p>
            </>
          )}
        </button>
      ) : (
        <p className="text-gray-600 text-xs text-center py-6">Видео не добавлено</p>
      )}

      {error && <p className="text-red-400 text-xs mt-2 text-center">{error}</p>}

      <input
        ref={fileRef}
        type="file"
        accept="video/mp4,video/webm"
        className="hidden"
        onChange={handleUpload}
      />

      {/* Fullscreen lightbox */}
      <AnimatePresence>
        {lightboxOpen && videoUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[500] flex items-center justify-center bg-black/90"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: "rgba(255,255,255,0.1)" }}
              onClick={() => setLightboxOpen(false)}
            >
              <X size={18} className="text-white" />
            </button>
            <motion.video
              initial={{ scale: 0.92 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.92 }}
              src={videoUrl}
              controls
              autoPlay
              playsInline
              className="max-h-[90dvh] max-w-full rounded-xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
