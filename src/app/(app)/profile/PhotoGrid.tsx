"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

type Photo = { id: string; url: string; isMain: boolean };

type Props = {
  photos: Photo[];
  lightboxIndex: number | null;
  onLightboxChange: (i: number | null) => void;
};

export function PhotoGrid({ photos, lightboxIndex, onLightboxChange }: Props) {
  const [mounted, setMounted] = useState(false);
  const isOpen = lightboxIndex !== null;

  // Mount guard for portal (SSR safe)
  useEffect(() => { setMounted(true); }, []);

  function prev() {
    if (lightboxIndex === null) return;
    onLightboxChange((lightboxIndex - 1 + photos.length) % photos.length);
  }
  function next() {
    if (lightboxIndex === null) return;
    onLightboxChange((lightboxIndex + 1) % photos.length);
  }

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onLightboxChange(null);
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, lightboxIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // z-80 = lightbox tier (above header z-40, modals z-60/70)
  const LIGHTBOX_Z = 80;

  const lightbox = isOpen && lightboxIndex !== null && mounted ? (
    createPortal(
      <div
        className="fixed inset-0 flex items-center justify-center"
        style={{ background: "rgba(0,0,0,0.94)", zIndex: LIGHTBOX_Z }}
        onClick={() => onLightboxChange(null)}
      >
        {/* Close */}
        <button
          className="absolute top-5 right-5 w-11 h-11 rounded-full flex items-center justify-center text-white transition-colors hover:bg-white/20"
          style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.1)" }}
          onClick={(e) => { e.stopPropagation(); onLightboxChange(null); }}
        >
          <X size={20} />
        </button>

        {/* Counter */}
        <span
          className="absolute top-6 left-1/2 -translate-x-1/2 text-xs text-gray-400 px-3 py-1 rounded-full"
          style={{ background: "rgba(0,0,0,0.5)" }}
        >
          {lightboxIndex + 1} / {photos.length}
        </span>

        {/* Prev */}
        {photos.length > 1 && (
          <button
            className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center text-white transition-colors hover:bg-white/20"
            style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.1)" }}
            onClick={(e) => { e.stopPropagation(); prev(); }}
          >
            <ChevronLeft size={22} />
          </button>
        )}

        {/* Image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photos[lightboxIndex].url}
          alt={`Фото ${lightboxIndex + 1}`}
          className="max-h-[90vh] max-w-[90vw] object-contain rounded-2xl select-none"
          onClick={(e) => e.stopPropagation()}
          draggable={false}
        />

        {/* Next */}
        {photos.length > 1 && (
          <button
            className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center text-white transition-colors hover:bg-white/20"
            style={{ background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.1)" }}
            onClick={(e) => { e.stopPropagation(); next(); }}
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>,
      document.body
    )
  ) : null;

  return (
    <>
      <div className="vm-card rounded-2xl p-4">
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">
          Фотографии · {photos.length}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo, i) => (
            <button
              key={photo.id}
              onClick={() => onLightboxChange(i)}
              className="aspect-square rounded-xl overflow-hidden relative focus:outline-none group"
              style={{ background: "rgba(255,255,255,0.05)" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt={`Фото ${i + 1}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              {photo.isMain && (
                <span
                  className="absolute bottom-1 left-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white pointer-events-none"
                  style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
                >
                  Главное
                </span>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors rounded-xl" />
            </button>
          ))}
        </div>
      </div>

      {lightbox}
    </>
  );
}
