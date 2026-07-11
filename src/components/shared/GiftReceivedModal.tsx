"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, Gift } from "lucide-react";
import { useRouter } from "next/navigation";
import { getPusherClient } from "@/lib/pusher-client";
import { userChannel, giftReceivedEvent } from "@/lib/pusher-server";

type GiftNotification = {
  userGiftId: string;
  giftName: string;
  giftEmoji: string;
  giftSlug: string;
  giftImageUrl: string | null;
  senderName: string;
  senderAvatar: string | null;
  senderId: string;
  message: string | null;
  matchId: string | null;
  createdAt: string;
};

type Props = { userId: string };

export function GiftReceivedModal({ userId }: Props) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [notification, setNotification] = useState<GiftNotification | null>(null);
  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const pusher = getPusherClient();
    const channel = pusher.subscribe(userChannel(userId));
    channel.bind(giftReceivedEvent, (payload: GiftNotification) => {
      setNotification(payload);
      // Auto-dismiss after 8 seconds
      setTimeout(() => setNotification(null), 8000);
    });

    return () => {
      channel.unbind(giftReceivedEvent);
      pusher.unsubscribe(userChannel(userId));
    };
  }, [userId]);

  if (!mounted) return null;

  const handleView = () => {
    setNotification(null);
    if (notification?.matchId) {
      router.push(`/matches/${notification.matchId}`);
    } else if (notification?.senderId) {
      router.push(`/users/${notification.senderId}`);
    }
  };

  return createPortal(
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ opacity: 0, scale: 0.88, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 10 }}
          transition={{ type: "spring", damping: 22, stiffness: 300 }}
          className="fixed left-1/2 -translate-x-1/2"
          style={{
            zIndex: 9999,
            bottom: "env(safe-area-inset-bottom, 90px)",
            marginBottom: 80,
            width: "min(360px, calc(100vw - 32px))",
          }}
        >
          <div
            className="rounded-3xl overflow-hidden"
            style={{
              background: "rgba(10,10,20,0.97)",
              border: "1px solid rgba(217,70,239,0.3)",
              boxShadow: "0 0 60px rgba(217,70,239,0.2), 0 16px 48px rgba(0,0,0,0.8)",
            }}
          >
            {/* Header bar */}
            <div
              className="flex items-center justify-between px-4 py-2.5"
              style={{ background: "rgba(217,70,239,0.1)", borderBottom: "1px solid rgba(217,70,239,0.15)" }}
            >
              <div className="flex items-center gap-1.5">
                <Gift size={12} className="text-fuchsia-400" />
                <span className="text-[11px] font-bold text-fuchsia-400 uppercase tracking-wide">Новый подарок</span>
              </div>
              <button
                onClick={() => setNotification(null)}
                className="w-5 h-5 flex items-center justify-center rounded-full"
                style={{ background: "rgba(255,255,255,0.08)" }}
              >
                <X size={10} className="text-gray-400" />
              </button>
            </div>

            {/* Content */}
            <div className="px-5 py-5 flex items-center gap-4">
              {/* Gift image — animated */}
              <motion.div
                initial={{ scale: 0, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", damping: 14, stiffness: 260, delay: 0.1 }}
                className="shrink-0"
              >
                {notification.giftImageUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={notification.giftImageUrl} alt={notification.giftName} className="w-16 h-16 object-contain" />
                  : <span className="text-5xl">{notification.giftEmoji}</span>
                }
              </motion.div>

              <div className="flex-1 min-w-0">
                {/* Sender avatar + name */}
                <div className="flex items-center gap-2 mb-1">
                  {notification.senderAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={notification.senderAvatar}
                      alt={notification.senderName}
                      className="w-6 h-6 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold"
                      style={{ background: "linear-gradient(135deg,rgba(217,70,239,0.4),rgba(139,92,246,0.4))", color: "#f0abfc" }}
                    >
                      {notification.senderName[0]?.toUpperCase()}
                    </div>
                  )}
                  <span className="text-xs text-gray-400 truncate">{notification.senderName}</span>
                </div>

                <p className="text-white font-bold text-sm leading-snug">
                  Подарил вам «{notification.giftName}»
                </p>

                {notification.message && (
                  <p className="text-gray-400 text-xs mt-1 leading-snug line-clamp-2 italic">
                    «{notification.message}»
                  </p>
                )}
              </div>
            </div>

            {/* Action */}
            <div className="px-4 pb-4">
              <motion.button
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                onClick={handleView}
                className="w-full py-2.5 rounded-2xl text-white font-semibold text-sm"
                style={{ background: "linear-gradient(135deg,#D946EF,#8B5CF6)" }}
              >
                Посмотреть
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
