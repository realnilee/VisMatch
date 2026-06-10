"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** "center" (default) | "bottom" — bottom sheet on mobile */
  position?: "center" | "bottom";
  /** z-index tier: "modal" (z-60/61) | "lightbox" (z-80/81) */
  tier?: "modal" | "lightbox";
};

export function Modal({ open, onClose, children, position = "center", tier = "modal" }: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const scrollY = useRef(0);

  useEffect(() => { setMounted(true); }, []);

  // Scroll-lock via position:fixed — only method that reliably works on iOS Safari.
  // We save/restore scroll position so the page doesn't jump on close.
  useEffect(() => {
    if (!open) return;
    scrollY.current = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY.current}px`;
    document.body.style.width = "100%";
    document.body.style.overflowY = "scroll"; // keeps scrollbar width stable on desktop
    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.width = "";
      document.body.style.overflowY = "";
      window.scrollTo(0, scrollY.current);
    };
  }, [open]);

  // ESC to close
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted) return null;

  const zOverlay = tier === "lightbox" ? 80 : 60;
  const zContent = tier === "lightbox" ? 81 : 61;
  const isBottom = position === "bottom";

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop — sits below content, dismisses on click */}
          <motion.div
            key="backdrop"
            className="fixed inset-0"
            style={{
              zIndex: zOverlay,
              background: "rgba(0,0,0,0.72)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* ── BOTTOM SHEET layout ─────────────────────────────────────────
           * The sheet anchors to the bottom of the viewport.
           * max-h limits it to 92dvh so a bit of backdrop shows above.
           * The children are responsible for their own sticky header +
           * overflow-y-auto content area (see ProfileActions for the pattern).
           * ──────────────────────────────────────────────────────────────── */}
          {isBottom && (
            <motion.div
              key="bottom-sheet"
              className="fixed bottom-0 left-0 right-0 flex flex-col"
              style={{
                zIndex: zContent,
                maxHeight: "92dvh",
                // Fallback for browsers without dvh
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                ["--fallback" as any]: "92vh",
              }}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 32, stiffness: 340, mass: 0.8 }}
              onClick={(e) => e.stopPropagation()}
            >
              {children}
            </motion.div>
          )}

          {/* ── CENTERED dialog layout ──────────────────────────────────── */}
          {!isBottom && (
            <motion.div
              key="center-dialog"
              className="fixed inset-0 flex items-center justify-center p-4"
              style={{ zIndex: zContent, pointerEvents: "none" }}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <div style={{ pointerEvents: "auto" }} onClick={(e) => e.stopPropagation()}>
                {children}
              </div>
            </motion.div>
          )}
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
