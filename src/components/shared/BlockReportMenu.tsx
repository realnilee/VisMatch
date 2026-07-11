"use client";

import { useState, useRef, useEffect } from "react";
import { MoreVertical, Ban, Flag, ShieldOff, Loader2 } from "lucide-react";
import { ReportModal } from "./ReportModal";

type Props = {
  targetUserId: string;
  targetName: string;
  initialBlocked?: boolean;
  onBlockChange?: (blocked: boolean) => void;
};

export function BlockReportMenu({ targetUserId, targetName, initialBlocked = false, onBlockChange }: Props) {
  const [open, setOpen] = useState(false);
  const [blocked, setBlocked] = useState(initialBlocked);
  const [blockLoading, setBlockLoading] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  async function handleBlock() {
    setOpen(false);
    setBlockLoading(true);
    try {
      const method = blocked ? "DELETE" : "POST";
      const res = await fetch(`/api/users/${targetUserId}/block`, { method });
      if (res.ok) {
        const next = !blocked;
        setBlocked(next);
        onBlockChange?.(next);
      }
    } finally {
      setBlockLoading(false);
    }
  }

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setOpen((o) => !o)}
          className="w-9 h-9 rounded-full flex items-center justify-center transition-colors hover:bg-white/8"
          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}
          aria-label="Действия"
        >
          {blockLoading
            ? <Loader2 size={16} className="text-gray-400 animate-spin" />
            : <MoreVertical size={16} className="text-gray-400" />}
        </button>

        {open && (
          <div
            className="absolute right-0 top-full mt-1.5 w-52 rounded-xl py-1 z-50"
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "0 8px 32px rgba(0,0,0,0.6)" }}
          >
            <button
              onClick={() => { setOpen(false); setShowReport(true); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors text-left"
            >
              <Flag size={14} className="text-fuchsia-400 shrink-0" />
              Пожаловаться
            </button>
            <div style={{ height: "1px", background: "rgba(255,255,255,0.06)", margin: "2px 0" }} />
            <button
              onClick={handleBlock}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-white/5 transition-colors text-left"
              style={{ color: blocked ? "#9ca3af" : "#f87171" }}
            >
              {blocked
                ? <><ShieldOff size={14} className="text-gray-400 shrink-0" />Разблокировать</>
                : <><Ban size={14} className="text-red-400 shrink-0" />Заблокировать</>}
            </button>
          </div>
        )}
      </div>

      {showReport && (
        <ReportModal
          targetUserId={targetUserId}
          targetName={targetName}
          onClose={() => setShowReport(false)}
        />
      )}
    </>
  );
}
