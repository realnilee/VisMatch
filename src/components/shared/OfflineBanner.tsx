"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { WifiOff, Wifi } from "lucide-react";

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      setOffline(false);
      setShowRestored(true);
      setTimeout(() => setShowRestored(false), 3000);
    };

    // Sync with current state on mount
    if (!navigator.onLine) setOffline(true);

    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  return (
    <AnimatePresence>
      {(offline || showRestored) && (
        <motion.div
          key={offline ? "offline" : "restored"}
          initial={{ y: -48, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -48, opacity: 0 }}
          transition={{ type: "spring", damping: 22, stiffness: 300 }}
          role="status"
          aria-live="polite"
          className="fixed top-0 left-0 right-0 z-[200] flex items-center justify-center gap-2.5 py-2.5 text-sm font-medium"
          style={
            offline
              ? { background: "rgba(239,68,68,0.92)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(248,113,113,0.4)" }
              : { background: "rgba(16,185,129,0.92)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(52,211,153,0.4)" }
          }
        >
          {offline ? (
            <>
              <WifiOff size={15} className="text-white shrink-0" />
              <span className="text-white">Нет интернета — некоторые функции недоступны</span>
            </>
          ) : (
            <>
              <Wifi size={15} className="text-white shrink-0" />
              <span className="text-white">Соединение восстановлено</span>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
