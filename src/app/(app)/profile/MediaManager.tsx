"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { Plus, Trash2, Star, Loader2, Camera, Image as ImageIcon, GripVertical } from "lucide-react";
import { UniversalLightbox } from "@/components/shared/UniversalLightbox";

export type MediaPhoto = { id: string; url: string; isMain: boolean; order: number };

type Props = {
  initialPhotos: MediaPhoto[];
  onRefresh: () => void;
  onCoverChange?: (url: string) => void;
};

export function MediaManager({ initialPhotos, onRefresh, onCoverChange }: Props) {
  const [photos, setPhotos] = useState<MediaPhoto[]>(initialPhotos);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragItem = useRef<number | null>(null);
  const dragOver = useRef<number | null>(null);
  const [dragActive, setDragActive] = useState<number | null>(null);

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

  // ── Drag-and-drop reorder ─────────────────────────────────────────────────
  function onDragStart(idx: number) {
    dragItem.current = idx;
    setDragActive(idx);
  }

  function onDragEnter(idx: number) {
    dragOver.current = idx;
  }

  async function onDragEnd() {
    setDragActive(null);
    const from = dragItem.current;
    const to = dragOver.current;
    dragItem.current = null;
    dragOver.current = null;
    if (from === null || to === null || from === to) return;

    const reordered = [...sorted];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    const withNewOrder = reordered.map((p, i) => ({ ...p, order: i }));
    setPhotos(withNewOrder);

    await fetch("/api/photos/reorder", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: withNewOrder.map((p) => p.id) }),
    }).catch(() => {});
  }

  // ── Delete ────────────────────────────────────────────────────────────────
  async function handleDelete(id: string) {
    if (photos.length <= 2) { alert("Нужно минимум 2 фото — добавь ещё, чтобы удалить это"); return; }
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
      const res = await fetch(`/api/photos/${id}`, { method: "PATCH" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        alert(d.error ?? "Не удалось установить аватар");
        return;
      }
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
      const data = await res.json().catch(() => ({}));
      if (data.url) onCoverChange?.(data.url);
      onRefresh();
    } catch { alert("Ошибка при установке обложки"); }
  }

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

      {/* Content responsibility notice */}
      <p className="text-[10px] text-gray-700 mb-3 leading-snug">
        Загружая фото, вы подтверждаете, что владеете правами на изображения и они не нарушают{" "}
        <a href="/community" target="_blank" rel="noopener" className="text-gray-600 underline underline-offset-1 hover:text-gray-400 transition-colors">
          правила сообщества
        </a>. Запрещены фото с несовершеннолетними.
      </p>

      {/* Grid */}
      <div className="grid grid-cols-3 gap-2">
        {sorted.map((photo, idx) => (
          <div
            key={photo.id}
            draggable
            onDragStart={() => onDragStart(idx)}
            onDragEnter={() => onDragEnter(idx)}
            onDragEnd={onDragEnd}
            onDragOver={(e) => e.preventDefault()}
            className="relative aspect-square rounded-xl overflow-hidden group cursor-grab active:cursor-grabbing select-none"
            style={{
              background: "rgba(255,255,255,0.04)",
              opacity: dragActive === idx ? 0.4 : 1,
              outline: dragOver.current === idx && dragActive !== null && dragActive !== idx
                ? "2px solid rgba(217,70,239,0.6)" : "none",
              transition: "opacity 0.15s, outline 0.1s",
            }}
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
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors pointer-events-none" />

            {/* Drag handle */}
            <div className="absolute top-1.5 left-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none">
              <GripVertical size={12} className="text-white/60" />
            </div>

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
                {photos.length > 2 && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setDeleteConfirm(photo.id); }}
                    className="w-6 h-6 rounded-full flex items-center justify-center hover:scale-110 transition-transform"
                    style={{ background: "rgba(0,0,0,0.75)", border: "1px solid rgba(248,113,113,0.4)" }}
                    title="Удалить"
                  >
                    <Trash2 size={10} className="text-red-400" />
                  </button>
                )}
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
        Перетаскивай фото для изменения порядка · наведи для действий
      </p>

      {/* Delete confirmation portal */}
      {mounted && deleteConfirm && createPortal(
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ zIndex: 150, background: "rgba(0,0,0,0.75)", backdropFilter: "blur(6px)" }}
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

      {/* Lightbox — uses UniversalLightbox */}
      {lightbox !== null && (
        <UniversalLightbox
          images={sorted.map((p) => ({ url: p.url }))}
          initialIndex={lightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
