"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { Cookie, X } from "lucide-react";

const STORAGE_KEY = "vm_cookies_accepted";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const accepted = localStorage.getItem(STORAGE_KEY);
      if (!accepted) setVisible(true);
    } catch {
      // localStorage unavailable (SSR / private mode)
    }
  }, []);

  function accept() {
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch { /* noop */ }
    setVisible(false);
  }

  function decline() {
    try { localStorage.setItem(STORAGE_KEY, "0"); } catch { /* noop */ }
    setVisible(false);
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: "spring", damping: 24, stiffness: 280 }}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-[60]"
        >
          <div
            className="rounded-2xl px-5 py-4 shadow-2xl"
            style={{
              background: "#0D0D1A",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 16px 48px rgba(0,0,0,0.6)",
            }}
          >
            {/* Close */}
            <button
              onClick={decline}
              className="absolute top-3 right-3 w-6 h-6 flex items-center justify-center rounded-full text-gray-600 hover:text-gray-400 transition-colors"
            >
              <X size={13} />
            </button>

            <div className="flex items-start gap-3 mb-3 pr-4">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: "rgba(217,70,239,0.1)", border: "1px solid rgba(217,70,239,0.2)" }}>
                <Cookie size={15} className="text-fuchsia-400" />
              </div>
              <div>
                <p className="text-white text-sm font-semibold leading-tight mb-1">Мы используем cookies</p>
                <p className="text-gray-500 text-xs leading-relaxed">
                  Необходимые — для авторизации. Аналитические — для улучшения сервиса. Подробнее в{" "}
                  <Link href="/privacy" className="text-fuchsia-400 hover:text-fuchsia-300 transition-colors underline underline-offset-2">
                    Политике конфиденциальности
                  </Link>
                  .
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <motion.button
                onClick={decline}
                whileTap={{ scale: 0.96 }}
                className="flex-1 py-2 rounded-xl text-xs font-medium text-gray-500 transition-colors hover:text-gray-300"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                Только необходимые
              </motion.button>
              <motion.button
                onClick={accept}
                whileTap={{ scale: 0.96 }}
                className="flex-1 py-2 rounded-xl text-xs font-semibold text-white"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
              >
                Принять все
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
