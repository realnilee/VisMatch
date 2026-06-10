"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { Plus, Trash2, Star, X, ChevronLeft, ChevronRight, Loader2, Camera, Image as ImageIcon } from "lucide-react";

export type MediaPhoto = { id: string; url: string; isMain: boolean; order: number };

type Props = {
  initialPhotos: MediaPhoto[];
  onRefresh: () => void;
};

export function MediaManager({ initialPhotos, onRefresh }: Props) {
  const [photos, setPhotos] = useState<MediaPhoto[]>(initialPhotos);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setMounted(true); }, []);

  // Keep local state in sync when parent refreshes (prop change)
  useEffect(() => { setPhotos(initialPhotos); }, [initialPhotos]);

  const sorted = [...photos].sort((a, b) => a.order - b.order);

  function markBusy(id: string) { setBusy((s) => new Set([...s, id])); }
  function clearBusy(id: string) { setBusy((s) => { const n = new Set(s); n.delete(id); return n; }); }

  // ── Upload ────────────────────────────────────────────────────────────────
  const handleUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    e.target.value = "";

    const available = 6 - photos.length;
    if (available <= 0) { alert("Максимум 6 фотографий"); return; }
    const toUpload = files.slice(0, available);

    setUploading(true);
    setUploadProgress(`Загружаем ${toUpload.length} фото…`);

    const fd = new FormData();
    toUpload.forEach((f) => fd.append("photos", f));

    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        alert(data.error ?? "Ошибка загрузки");
        return;
      }

      setUploadProgress("Готово!");
      setTimeout(() => setUploadProgress(null), 1500);
      onRefresh();
    } catch {
      alert("Ошибка сети при загрузке");
    } finally {
      setUploading(false);
    }
  }, [photos.length, onRefresh]);

  // ── Delete ────────────────────────────────────────────────────────────────
  async function handleDelete(id: string) {
    if (photos.length <= 1) { alert("Нельзя удалить последнее фото"); return; }
    setDeleteConfirm(null);
    markBusy(id);
    try {
      const res = await fetch(`/api/photos/${id}`, { method: "DELETE" });
      if (!res.ok) { const d = await res.json().catch(() => ({})); alert(d.error ?? "Ошибка"); return; }
      setPhotos((prev) => prev.filter((p) => p.id !== id));
      onRefresh();
    } finally {
      clearBusy(id);
    }
  }

  // ── Set avatar ────────────────────────────────────────────────────────────
  async function handleSetAvatar(id: string) {
    markBusy(id);
    try {
      await fetch(`/api/photos/${id}`, { method: "PATCH" });
      setPhotos((prev) => prev.map((p) => ({ ...p, isMain: p.id === id })));
      onRefresh();
    } finally { clearBusy(id); }
  }

  // ── Set cover ─────────────────────────────────────────────────────────────
  async function handleSetCover(url: string) {
    try {
      // Convert existing photo URL to a cover by re-uploading via cover endpoint
      // We fetch the image, convert to blob, then POST to /api/profile/cover
      const blob = await fetch(url).then((r) => r.blob());
      const ext = url.split(".").pop()?.split("?")[0] ?? "jpg";
      const file = new File([blob], `cover.${ext}`, { type: blob.type });
      const fd = new FormData();
      fd.append("cover", file);
      const res = await fetch("/api/profile/cover", { method: "POST", body: fd });
      if (!res.ok) { const d = await res.json().catch(() => ({})); alert(d.error ?? "Ошибка"); return; }
      onRefresh();
    } catch { alert("Ошибка при установке обложки"); }
  }

  // ── Lightbox ──────────────────────────────────────────────────────────────
  function lbPrev() { if (lightbox !== null) setLightbox((lightbox - 1 + sorted.length) % sorted.length); }
  function lbNext() { if (lightbox !== null) setLightbox((lightbox + 1) % sorted.length); }

  // Keyboard nav for lightbox
  useEffect(() => {
    if (lightbox === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowLeft") lbPrev();
      if (e.key === "ArrowRight") lbNext();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="vm-card rounded-2xl p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <p className="text-xs text-gray-500 uppercase tracking-wider">
            Фотографии · {photos.length}/6
          </p>
          {uploadProgress && (
            <span className="text-xs text-fuchsia-400 font-medium animate-pulse">{uploadProgress}</span>
          )}
        </div>
        {photos.length < 6 && (
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="vm-btn-ghost flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs"
          >
            {uploading ? <Loader2 size={11} className="animate-spin" /> : <Plus size={11} />}
            Добавить
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={handleUpload}
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-2">
        {sorted.map((photo, idx) => (
          <div
            key={photo.id}
            className="relative aspect-square rounded-xl overflow-hidden group cursor-pointer select-none"
            style={{ background: "rgba(255,255,255,0.04)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url}
              alt={`Фото ${idx + 1}`}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              onClick={() => setLightbox(idx)}
              draggable={false}
            />

            {/* Hover dim */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors" />

            {/* Avatar badge */}
            {photo.isMain && (
              <span className="absolute bottom-1.5 left-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white pointer-events-none z-10"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}>
                Аватар
              </span>
            )}

            {/* Busy overlay */}
            {busy.has(photo.id) && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-20">
                <Loader2 size={18} className="text-white animate-spin" />
              </div>
            )}

            {/* Action buttons (hover) */}
            {!busy.has(photo.id) && (
              <div className="absolute top-1.5 right-1.5 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                {!photo.isMain && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleSetAvatar(photo.id); }}
                    className="w-6 h-6 rounded-full flex items-center justify-center hover:scale-110 transition-transform"
                    style={{ background: "rgba(0,0,0,0.75)", border: "1px solid rgba(250,204,21,0.4)" }}
                    title="Сделать аватаром"
                  >
                    <Star size={10} className="text-yellow-400" />
                  </button>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); handleSetCover(photo.url); }}
                  className="w-6 h-6 rounded-full flex items-center justify-center hover:scale-110 transition-transform"
                  style={{ background: "rgba(0,0,0,0.75)", border: "1px solid rgba(139,92,246,0.4)" }}
                  title="Сделать обложкой"
                >
                  <ImageIcon size={10} className="text-violet-400" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDeleteConfirm(photo.id); }}
                  className="w-6 h-6 rounded-full flex items-center justify-center hover:scale-110 transition-transform"
                  style={{ background: "rgba(0,0,0,0.75)", border: "1px solid rgba(248,113,113,0.4)" }}
                  title="Удалить"
                >
                  <Trash2 size={10} className="text-red-400" />
                </button>
              </div>
            )}
          </div>
        ))}

        {/* Upload slot */}
        {photos.length < 6 && (
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="aspect-square rounded-xl flex flex-col items-center justify-center gap-2 transition-all active:scale-95"
            style={{
              background: "rgba(255,255,255,0.02)",
              border: "1.5px dashed rgba(255,255,255,0.09)",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(217,70,239,0.4)"; e.currentTarget.style.background = "rgba(217,70,239,0.04)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}
          >
            {uploading
              ? <Loader2 size={18} className="text-fuchsia-400 animate-spin" />
              : <Camera size={18} className="text-gray-600" />}
            <span className="text-[11px] text-gray-600">
              {uploading ? "Загрузка…" : "Добавить"}
            </span>
          </button>
        )}
      </div>

      {/* Hint */}
      <p className="text-[11px] text-gray-600 mt-2.5 text-center">
        Наведи на фото — появятся кнопки действий
      </p>

      {/* Delete confirmation portal */}
      {mounted && deleteConfirm && createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ zIndex: 70, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }}
          onClick={() => setDeleteConfirm(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-6 text-center"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <Trash2 size={26} className="text-red-400 mx-auto mb-3" />
            <h3 className="text-white font-bold mb-1.5">Удалить фото?</h3>
            <p className="text-gray-400 text-sm mb-5">Это действие нельзя отменить.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="vm-btn-ghost flex-1 py-2.5 rounded-xl text-sm">
                Отмена
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 py-2.5 rounded-xl text-sm text-white font-medium hover:brightness-110 active:scale-95 transition-all"
                style={{ background: "rgba(239,68,68,0.85)" }}>
                Удалить
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Lightbox portal */}
      {mounted && lightbox !== null && createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center"
          style={{ zIndex: 80, background: "rgba(0,0,0,0.96)" }}
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
            style={{ background: "rgba(255,255,255,0.1)" }}
            onClick={(e) => { e.stopPropagation(); setLightbox(null); }}
          >
            <X size={17} className="text-white" />
          </button>
          <span className="absolute top-6 left-1/2 -translate-x-1/2 text-xs text-gray-400 px-3 py-1 rounded-full"
            style={{ background: "rgba(0,0,0,0.5)" }}>
            {lightbox + 1} / {sorted.length}
          </span>
          {sorted.length > 1 && (
            <>
              <button className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
                style={{ background: "rgba(255,255,255,0.1)" }}
                onClick={(e) => { e.stopPropagation(); lbPrev(); }}>
                <ChevronLeft size={20} className="text-white" />
              </button>
              <button className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
                style={{ background: "rgba(255,255,255,0.1)" }}
                onClick={(e) => { e.stopPropagation(); lbNext(); }}>
                <ChevronRight size={20} className="text-white" />
              </button>
            </>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={sorted[lightbox].url}
            alt=""
            className="max-h-[88vh] max-w-[92vw] object-contain rounded-xl select-none"
            draggable={false}
            onClick={(e) => e.stopPropagation()}
          />
        </div>,
        document.body
      )}
    </div>
  );
}
