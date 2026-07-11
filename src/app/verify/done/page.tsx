"use client";

import { useEffect } from "react";
import { CheckCircle } from "lucide-react";

// Shown in the Persona new-tab after verification completes.
// Auto-closes after 2 seconds; falls back to a "close this tab" message.
export default function VerifyDonePage() {
  useEffect(() => {
    const t = setTimeout(() => {
      try { window.close(); } catch { /* can't close if not opened by script */ }
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center gap-5 px-4"
      style={{ backgroundColor: "#0A0A14" }}
    >
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center"
        style={{ background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.25)" }}
      >
        <CheckCircle size={30} className="text-green-400" />
      </div>
      <div className="text-center">
        <p className="text-white font-bold text-lg">Возраст подтверждён!</p>
        <p className="text-gray-400 text-sm mt-1">
          Вернись на вкладку VisMatch — она обновится автоматически.
        </p>
      </div>
    </div>
  );
}
